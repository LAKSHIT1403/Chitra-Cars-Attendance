-- Chitra Cars Attendance — advance-notice rule for leave
-- Leave must be requested at least N days before it starts (default 7). The client
-- (src/lib/leaveValidation.ts) enforces this for UX, but the DB is the guarantee:
-- a BEFORE INSERT trigger rejects a too-soon request even if the client is bypassed.
-- N is configurable in Admin → Settings.

alter table settings
  add column if not exists leave_notice_days int not null default 7
    check (leave_notice_days >= 0);

create or replace function leave_request_notice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  s       settings%rowtype;
  today   date;
  earliest date;
begin
  select * into s from settings where id = true;
  today := (now() at time zone s.timezone)::date;
  earliest := today + s.leave_notice_days;

  if new.start_date < earliest then
    raise exception 'Leave must be requested at least % day(s) in advance (earliest start %).',
      s.leave_notice_days, to_char(earliest, 'YYYY-MM-DD')
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger leave_request_notice_trg
  before insert on leave_requests
  for each row execute function leave_request_notice();

revoke all on function leave_request_notice() from public;
