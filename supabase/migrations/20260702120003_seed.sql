-- Baseline reference data. Safe to run once (idempotent on name).
-- The first manager must be created after their auth user exists — see
-- README "Bootstrapping the first manager". This file seeds only leave types.

insert into leave_types (name, annual_quota) values
  ('Casual', 12),
  ('Sick',   8),
  ('Earned', 15)
on conflict (name) do nothing;
