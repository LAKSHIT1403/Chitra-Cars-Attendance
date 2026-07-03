-- Chitra Cars Attendance — Row Level Security
-- Non-negotiable: RLS on every table. Role lives in the DB, enforced here.
-- Employees can NEVER modify attendance history (no update/delete policy for them).

-- ---------------------------------------------------------------------------
-- Helper functions (SECURITY DEFINER to avoid recursive RLS on `employees`).
-- These run as the definer, so they can read `employees` without triggering
-- the very policies we are defining.
-- ---------------------------------------------------------------------------
create or replace function current_employee_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from employees where auth_user_id = auth.uid()
$$;

create or replace function is_manager()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from employees
    where auth_user_id = auth.uid() and role = 'manager' and active
  )
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table employees          enable row level security;
alter table weekly_off_rules   enable row level security;
alter table attendance_records enable row level security;
alter table leave_types        enable row level security;
alter table leave_balances     enable row level security;
alter table leave_requests     enable row level security;
alter table holidays           enable row level security;
alter table audit_log          enable row level security;
alter table settings           enable row level security;

-- ---------------------------------------------------------------------------
-- employees
--   read: own row, or any if manager
--   write: managers only (admin manages the roster; role changes are privileged)
-- ---------------------------------------------------------------------------
create policy employees_select on employees for select
  using (auth_user_id = auth.uid() or is_manager());

create policy employees_insert on employees for insert
  with check (is_manager());

create policy employees_update on employees for update
  using (is_manager()) with check (is_manager());

create policy employees_delete on employees for delete
  using (is_manager());

-- ---------------------------------------------------------------------------
-- weekly_off_rules — employee reads own; managers manage all
-- ---------------------------------------------------------------------------
create policy weekly_off_select on weekly_off_rules for select
  using (employee_id = current_employee_id() or is_manager());

create policy weekly_off_write on weekly_off_rules for all
  using (is_manager()) with check (is_manager());

-- ---------------------------------------------------------------------------
-- attendance_records — the heart of the trust model
--   select: own rows, or all if manager
--   insert: employee may insert ONLY their own self-check-in (qr|geo);
--           managers may insert corrections (source = manager)
--   update/delete: managers ONLY. No employee update/delete policy exists,
--           so employees can never alter history — not even their own rows.
-- Server-side triggers still override time/late/marked_by on insert.
-- ---------------------------------------------------------------------------
create policy attendance_select on attendance_records for select
  using (employee_id = current_employee_id() or is_manager());

create policy attendance_insert_self on attendance_records for insert
  with check (
    employee_id = current_employee_id()
    and source in ('qr', 'geo')
  );

create policy attendance_insert_manager on attendance_records for insert
  with check (is_manager() and source = 'manager');

create policy attendance_update_manager on attendance_records for update
  using (is_manager()) with check (is_manager());

create policy attendance_delete_manager on attendance_records for delete
  using (is_manager());

-- ---------------------------------------------------------------------------
-- leave_types — everyone reads; managers manage
-- ---------------------------------------------------------------------------
create policy leave_types_select on leave_types for select
  using (auth.uid() is not null);

create policy leave_types_write on leave_types for all
  using (is_manager()) with check (is_manager());

-- ---------------------------------------------------------------------------
-- leave_balances — employee reads own; only managers/triggers write
-- (approval trigger runs SECURITY DEFINER, bypassing these for the decrement)
-- ---------------------------------------------------------------------------
create policy leave_balances_select on leave_balances for select
  using (employee_id = current_employee_id() or is_manager());

create policy leave_balances_write on leave_balances for all
  using (is_manager()) with check (is_manager());

-- ---------------------------------------------------------------------------
-- leave_requests
--   select: own, or all if manager
--   insert: employee creates own request (must be pending, undecided)
--   update: managers only (approve/decline). Employees cannot edit after submit.
-- ---------------------------------------------------------------------------
create policy leave_requests_select on leave_requests for select
  using (employee_id = current_employee_id() or is_manager());

create policy leave_requests_insert_self on leave_requests for insert
  with check (
    employee_id = current_employee_id()
    and status = 'pending'
    and decided_by is null
  );

create policy leave_requests_update_manager on leave_requests for update
  using (is_manager()) with check (is_manager());

create policy leave_requests_delete_manager on leave_requests for delete
  using (is_manager());

-- ---------------------------------------------------------------------------
-- holidays — everyone reads; managers manage
-- ---------------------------------------------------------------------------
create policy holidays_select on holidays for select
  using (auth.uid() is not null);

create policy holidays_write on holidays for all
  using (is_manager()) with check (is_manager());

-- ---------------------------------------------------------------------------
-- audit_log — append-only, manager-readable. No update/delete for anyone.
-- Rows are written by SECURITY DEFINER triggers, not directly by clients.
-- ---------------------------------------------------------------------------
create policy audit_log_select on audit_log for select
  using (is_manager());

-- ---------------------------------------------------------------------------
-- settings — everyone reads (check-in needs workday_start/geofence);
-- managers write.
-- ---------------------------------------------------------------------------
create policy settings_select on settings for select
  using (auth.uid() is not null);

create policy settings_write on settings for all
  using (is_manager()) with check (is_manager());
