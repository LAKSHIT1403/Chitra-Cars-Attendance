-- Chitra Cars Attendance — compute check-in date/late in the dealership's local
-- timezone, not UTC. Attendance feeds salaries; with UTC, an evening check-in in
-- India (UTC+5:30) would record on the wrong calendar day and mis-flag "late".

alter table settings add column if not exists timezone text not null default 'Asia/Kolkata';

create or replace function attendance_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  s          settings%rowtype;
  local_ts   timestamp;    -- wall-clock time in the dealership timezone
  dow        int;
  off_days   int[];
  is_off     boolean := false;
  actor      uuid := current_employee_id();
begin
  select * into s from settings where id = true;

  if new.source in ('qr', 'geo') then
    -- server owns the time; interpret it in the dealership's local timezone
    local_ts := now() at time zone s.timezone;
    new.check_in_time := now();
    new.status := 'present';
    new.date := local_ts::date;
    new.marked_by := actor;

    -- late = local check-in time later than workday_start + grace
    new.late := (local_ts::time > (s.workday_start + make_interval(mins => s.grace_minutes)));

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
    if new.marked_by is null then
      new.marked_by := actor;
    end if;
  end if;

  return new;
end;
$$;
