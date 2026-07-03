-- Chitra Cars Attendance — base schema
-- Source of truth for the database. See CLAUDE.md "Data model" and "Security model".
-- Design goal: tamper-resistant marking, immutable history, full audit trail.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type employee_role as enum ('employee', 'manager');

-- Exactly one status per employee per day (see day-status precedence in src/lib).
-- Stored statuses are the *record* facts; 'holiday'/'weekly off'/'not yet marked'
-- are resolved at read time and are NOT stored here.
create type attendance_status as enum ('present', 'absent', 'leave');

create type attendance_source as enum ('qr', 'geo', 'manager');

create type leave_status as enum ('pending', 'approved', 'declined');

-- ---------------------------------------------------------------------------
-- employees
-- ---------------------------------------------------------------------------
create table employees (
  id            uuid primary key default gen_random_uuid(),
  auth_user_id  uuid not null unique references auth.users (id) on delete restrict,
  name          text not null,
  phone         text,
  role          employee_role not null default 'employee',
  join_date     date not null default current_date,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- weekly_off_rules — per-employee weekly offs, forward-only history.
-- Computing a past month must use the rule effective *then* (never rewrite).
-- days_of_week uses ISO dow: 0=Sunday .. 6=Saturday (matches extract(dow)).
-- ---------------------------------------------------------------------------
create table weekly_off_rules (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references employees (id) on delete cascade,
  days_of_week   int[] not null default '{}',
  effective_from date not null,
  created_at     timestamptz not null default now(),
  constraint weekly_off_rules_dow_range
    check (days_of_week <@ array[0,1,2,3,4,5,6]),
  unique (employee_id, effective_from)
);

-- ---------------------------------------------------------------------------
-- attendance_records — immutable history. FKs on delete restrict.
-- One record per employee per day.
-- Coordinates recorded for geo check-ins so anomalies stay auditable
-- (security model: GPS is client-reported/spoofable — record it, validate server-side).
-- ---------------------------------------------------------------------------
create table attendance_records (
  id                uuid primary key default gen_random_uuid(),
  employee_id       uuid not null references employees (id) on delete restrict,
  date              date not null default current_date,
  status            attendance_status not null default 'present',
  check_in_time     timestamptz,
  late              boolean not null default false,
  worked_on_off_day boolean not null default false,
  source            attendance_source not null,
  check_in_lat      double precision,
  check_in_lng      double precision,
  marked_by         uuid references employees (id) on delete restrict,
  note              text,
  created_at        timestamptz not null default now(),
  unique (employee_id, date)
);

create index attendance_records_date_idx on attendance_records (date);
create index attendance_records_employee_date_idx on attendance_records (employee_id, date);

-- ---------------------------------------------------------------------------
-- leave_types & balances
-- ---------------------------------------------------------------------------
create table leave_types (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  annual_quota int not null check (annual_quota >= 0)
);

create table leave_balances (
  employee_id   uuid not null references employees (id) on delete cascade,
  leave_type_id uuid not null references leave_types (id) on delete restrict,
  year          int not null,
  remaining     numeric(5,1) not null check (remaining >= 0),
  primary key (employee_id, leave_type_id, year)
);

-- ---------------------------------------------------------------------------
-- leave_requests — single-level approval (any manager).
-- Approval decrements the year's balance; decline does not (handled in trigger).
-- ---------------------------------------------------------------------------
create table leave_requests (
  id            uuid primary key default gen_random_uuid(),
  employee_id   uuid not null references employees (id) on delete restrict,
  leave_type_id uuid not null references leave_types (id) on delete restrict,
  start_date    date not null,
  end_date      date not null,
  reason        text,
  status        leave_status not null default 'pending',
  decided_by    uuid references employees (id) on delete restrict,
  decision_note text,
  created_at    timestamptz not null default now(),
  constraint leave_requests_date_order check (end_date >= start_date)
);

create index leave_requests_status_idx on leave_requests (status);
create index leave_requests_employee_idx on leave_requests (employee_id);

-- ---------------------------------------------------------------------------
-- holidays — dealership-wide
-- ---------------------------------------------------------------------------
create table holidays (
  id   uuid primary key default gen_random_uuid(),
  date date not null unique,
  name text not null
);

-- ---------------------------------------------------------------------------
-- audit_log — append-only. Manager corrections write here via trigger.
-- ---------------------------------------------------------------------------
create table audit_log (
  id           uuid primary key default gen_random_uuid(),
  actor_id     uuid references employees (id) on delete restrict,
  action       text not null,
  target_table text not null,
  target_id    uuid,
  old_value    jsonb,
  new_value    jsonb,
  note         text,
  created_at   timestamptz not null default now()
);

create index audit_log_target_idx on audit_log (target_table, target_id);
create index audit_log_created_idx on audit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- settings — singleton row (enforced by check on a fixed id)
-- ---------------------------------------------------------------------------
create table settings (
  id                 boolean primary key default true,
  workday_start      time not null default '09:30',
  grace_minutes      int not null default 15 check (grace_minutes >= 0),
  geofence_lat       double precision,
  geofence_lng       double precision,
  geofence_radius_m  int check (geofence_radius_m > 0),
  qr_rotation_minutes int not null default 5 check (qr_rotation_minutes > 0),
  constraint settings_singleton check (id = true)
);

insert into settings (id) values (true);
