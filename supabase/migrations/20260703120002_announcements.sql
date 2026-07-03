-- Chitra Cars Attendance — announcements / notice board
-- Managers post dealership notices (new stock, month-end push, holidays reminders);
-- every signed-in employee reads them. Same RLS shape as `holidays`:
-- read for any authenticated user, write for managers only.

create table announcements (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  body       text not null,
  pinned     boolean not null default false,
  created_by uuid references employees (id) on delete set null,
  created_at timestamptz not null default now()
);

create index announcements_created_idx on announcements (created_at desc);

alter table announcements enable row level security;

create policy announcements_select on announcements for select
  using (auth.uid() is not null);

create policy announcements_write on announcements for all
  using (is_manager()) with check (is_manager());
