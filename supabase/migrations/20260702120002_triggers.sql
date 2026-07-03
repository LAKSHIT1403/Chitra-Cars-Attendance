-- Chitra Cars Attendance — triggers
-- Server owns the truth: time, late detection, off-day flag, audit, balances.
-- All enforced here (not in app code) so they cannot be bypassed by a client.

-- ---------------------------------------------------------------------------
-- Self check-in hardening (BEFORE INSERT on attendance_records)
--   For qr/geo self check-ins:
--     * check_in_time is forced to now() — never trust a client timestamp
--     * status is forced to 'present'
--     * late is computed from settings (workday_start + grace_minutes)
--     * worked_on_off_day is derived from the weekly_off rule effective on the date
--     * marked_by is set to the checking-in employee
--   Manager corrections (source = 'manager') keep their supplied values but
--   still get marked_by defaulted to the acting manager.
-- ---------------------------------------------------------------------------
create or replace function attendance_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  s          settings%rowtype;
  dow        int;
  off_days   int[];
  is_off     boolean := false;
  actor      uuid := current_employee_id();
begin
  select * into s from settings where id = true;

  if new.source in ('qr', 'geo') then
    -- server sets the time, always
    new.check_in_time := now();
    new.status := 'present';
    new.date := (now() at time zone 'utc')::date;
    new.marked_by := actor;

    -- late = check-in later than workday_start + grace
    new.late := (now()::time > (s.workday_start + make_interval(mins => s.grace_minutes)));

    -- worked_on_off_day: is today one of this employee's effective off days?
    dow := extract(dow from new.date)::int;  -- 0=Sun..6=Sat
    select w.days_of_week into off_days
    from weekly_off_rules w
    where w.employee_id = new.employee_id
      and w.effective_from <= new.date
    order by w.effective_from desc
    limit 1;

    if off_days is not null and dow = any (off_days) then
      is_off := true;
    end if;
    new.worked_on_off_day := is_off;

  else
    -- manager correction: record who acted if not provided
    if new.marked_by is null then
      new.marked_by := actor;
    end if;
  end if;

  return new;
end;
$$;

create trigger attendance_before_insert_trg
  before insert on attendance_records
  for each row execute function attendance_before_insert();

-- ---------------------------------------------------------------------------
-- Audit every manager correction to attendance (UPDATE / DELETE).
-- No silent edits: actor, old + new value, timestamp captured.
-- ---------------------------------------------------------------------------
create or replace function attendance_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    insert into audit_log (actor_id, action, target_table, target_id, old_value, new_value, note)
    values (current_employee_id(), 'attendance.update', 'attendance_records', old.id,
            to_jsonb(old), to_jsonb(new), new.note);
    return new;
  elsif tg_op = 'DELETE' then
    insert into audit_log (actor_id, action, target_table, target_id, old_value, new_value, note)
    values (current_employee_id(), 'attendance.delete', 'attendance_records', old.id,
            to_jsonb(old), null, old.note);
    return old;
  end if;
  return null;
end;
$$;

create trigger attendance_audit_trg
  after update or delete on attendance_records
  for each row execute function attendance_audit();

-- ---------------------------------------------------------------------------
-- Leave decision → balance + audit (AFTER UPDATE on leave_requests)
--   Approval decrements the year's remaining balance for that leave type.
--   Decline does not. Only fires on a pending → approved/declined transition.
-- ---------------------------------------------------------------------------
create or replace function leave_decision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  days numeric;
begin
  if old.status = 'pending' and new.status <> 'pending' then
    if new.status = 'approved' then
      days := (new.end_date - new.start_date) + 1;  -- inclusive span
      update leave_balances
      set remaining = remaining - days
      where employee_id = new.employee_id
        and leave_type_id = new.leave_type_id
        and year = extract(year from new.start_date)::int;
    end if;

    insert into audit_log (actor_id, action, target_table, target_id, old_value, new_value, note)
    values (current_employee_id(), 'leave.' || new.status, 'leave_requests', new.id,
            to_jsonb(old), to_jsonb(new), new.decision_note);
  end if;
  return new;
end;
$$;

create trigger leave_decision_trg
  after update on leave_requests
  for each row execute function leave_decision();
