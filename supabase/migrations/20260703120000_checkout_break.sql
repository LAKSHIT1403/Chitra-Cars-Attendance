-- Chitra Cars Attendance — check-out + lunch break
-- Adds a proper end-of-day check-out and a lunch break punch. Like check-in, these
-- self-service punches go ONLY through SECURITY DEFINER RPCs so the server owns the
-- timestamps and RLS stays locked (no direct client update policy exists for the
-- employee's own row). Unlike check-in they are NOT geofenced — an employee leaving
-- the showroom must not be trapped — but GPS is still recorded for audit.

alter table attendance_records
  add column if not exists check_out_time timestamptz,
  add column if not exists break_start    timestamptz,
  add column if not exists break_end       timestamptz,
  add column if not exists check_out_lat   double precision,
  add column if not exists check_out_lng   double precision;

-- ---------------------------------------------------------------------------
-- Self-service updates should NOT read as manager corrections. The audit trigger
-- logs attendance UPDATE/DELETE for the audit story; guard it so it only fires
-- when the actor is editing SOMEONE ELSE's row (i.e. a manager correction).
-- A check-out / break by the employee on their own row is not audited.
-- ---------------------------------------------------------------------------
create or replace function attendance_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if current_employee_id() is distinct from old.employee_id then
      insert into audit_log (actor_id, action, target_table, target_id, old_value, new_value, note)
      values (current_employee_id(), 'attendance.update', 'attendance_records', old.id,
              to_jsonb(old), to_jsonb(new), new.note);
    end if;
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

-- ---------------------------------------------------------------------------
-- Resolve the caller's attendance row for *today* (in the dealership timezone),
-- locking it so concurrent punches can't race. Shared by the three RPCs below.
-- ---------------------------------------------------------------------------
create or replace function my_today_record()
returns attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  me    uuid := current_employee_id();
  today date;
  rec   attendance_records;
begin
  if me is null then
    raise exception 'No employee record for the current user' using errcode = '42501';
  end if;
  today := (now() at time zone (select timezone from settings where id = true))::date;

  select * into rec
  from attendance_records
  where employee_id = me and date = today
  for update;

  if rec.id is null then
    raise exception 'Check in first.' using errcode = 'P0001';
  end if;
  return rec;
end;
$$;

-- ---------------------------------------------------------------------------
-- Check out. Requires a check-in today, no prior check-out, and any lunch break
-- already ended. Records optional GPS for audit but never rejects on location.
-- ---------------------------------------------------------------------------
create or replace function check_out(p_lat double precision default null, p_lng double precision default null)
returns attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  rec attendance_records := my_today_record();
begin
  if rec.check_out_time is not null then
    raise exception 'You have already checked out today.' using errcode = 'P0001';
  end if;
  if rec.break_start is not null and rec.break_end is null then
    raise exception 'End your lunch break before checking out.' using errcode = 'P0001';
  end if;

  update attendance_records
  set check_out_time = now(), check_out_lat = p_lat, check_out_lng = p_lng
  where id = rec.id
  returning * into rec;
  return rec;
end;
$$;

-- ---------------------------------------------------------------------------
-- Start lunch break. Requires checked-in, not checked-out, no open/finished break.
-- ---------------------------------------------------------------------------
create or replace function start_break()
returns attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  rec attendance_records := my_today_record();
begin
  if rec.check_out_time is not null then
    raise exception 'You have already checked out today.' using errcode = 'P0001';
  end if;
  if rec.break_start is not null then
    raise exception 'You have already taken your lunch break today.' using errcode = 'P0001';
  end if;

  update attendance_records set break_start = now() where id = rec.id returning * into rec;
  return rec;
end;
$$;

-- ---------------------------------------------------------------------------
-- End lunch break. Requires an open break.
-- ---------------------------------------------------------------------------
create or replace function end_break()
returns attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  rec attendance_records := my_today_record();
begin
  if rec.break_start is null then
    raise exception 'Start your lunch break first.' using errcode = 'P0001';
  end if;
  if rec.break_end is not null then
    raise exception 'Your lunch break is already ended.' using errcode = 'P0001';
  end if;

  update attendance_records set break_end = now() where id = rec.id returning * into rec;
  return rec;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants: internal helper is server-only; the three punches are authenticated-only.
-- ---------------------------------------------------------------------------
revoke all on function my_today_record()                                  from public;
revoke all on function check_out(double precision, double precision)       from public;
revoke all on function start_break()                                       from public;
revoke all on function end_break()                                         from public;
grant execute on function check_out(double precision, double precision)    to authenticated;
grant execute on function start_break()                                    to authenticated;
grant execute on function end_break()                                      to authenticated;
