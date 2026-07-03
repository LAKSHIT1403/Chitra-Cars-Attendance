-- Chitra Cars Attendance — server-side check-in (QR + geofence)
-- Security model (CLAUDE.md): GPS is client-reported/spoofable and QR photos leak,
-- so self check-ins must be VALIDATED SERVER-SIDE. We route them through
-- SECURITY DEFINER RPCs and remove the direct self-insert RLS policy so a client
-- can never insert an attendance row without passing validation.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- app_secrets — server-only. RLS enabled with NO policies, so no client can
-- read it; only SECURITY DEFINER functions (which bypass RLS) can. Holds the
-- HMAC key that backs the rotating QR token.
-- ---------------------------------------------------------------------------
create table app_secrets (
  id         boolean primary key default true,
  qr_secret  text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  constraint app_secrets_singleton check (id = true)
);
alter table app_secrets enable row level security;
insert into app_secrets (id) values (true);

-- ---------------------------------------------------------------------------
-- Remove direct self-insert: self check-ins now MUST go through the RPCs below.
-- Manager-correction insert (source = 'manager') stays; the RPCs are DEFINER so
-- they bypass RLS entirely.
-- ---------------------------------------------------------------------------
drop policy if exists attendance_insert_self on attendance_records;

-- ---------------------------------------------------------------------------
-- Rotating QR token = truncated HMAC(secret, current time-bucket).
-- Bucket width comes from settings.qr_rotation_minutes. A photographed code
-- stops working once the bucket advances.
-- ---------------------------------------------------------------------------
create or replace function qr_token_for_bucket(p_bucket bigint)
returns text
language sql
stable
security definer
set search_path = public, extensions
as $$
  select substr(
    encode(
      extensions.hmac(p_bucket::text, (select qr_secret from app_secrets where id = true), 'sha256'),
      'hex'),
    1, 16)
$$;

create or replace function current_qr_bucket()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select floor(
    extract(epoch from now())
    / (greatest((select qr_rotation_minutes from settings where id = true), 1) * 60)
  )::bigint
$$;

-- Manager-facing: the token to render on the showroom QR display right now.
create or replace function current_qr_token()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not is_manager() then
    raise exception 'Only managers can read the QR token' using errcode = '42501';
  end if;
  return qr_token_for_bucket(current_qr_bucket());
end;
$$;

-- ---------------------------------------------------------------------------
-- Haversine distance (metres) between two lat/lng points.
-- ---------------------------------------------------------------------------
create or replace function haversine_m(
  lat1 double precision, lng1 double precision,
  lat2 double precision, lng2 double precision)
returns double precision
language sql
immutable
as $$
  select 2 * 6371000 * asin(sqrt(
      power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2))
      * power(sin(radians(lng2 - lng1) / 2), 2)
  ))
$$;

-- ---------------------------------------------------------------------------
-- Shared insert path. Validation happens in the callers; this just writes the
-- row for the calling employee. The BEFORE INSERT trigger still owns time,
-- late, status, date and worked_on_off_day — this cannot forge them.
-- ---------------------------------------------------------------------------
create or replace function do_self_check_in(
  p_source attendance_source,
  p_lat    double precision,
  p_lng    double precision)
returns attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  me  uuid := current_employee_id();
  rec attendance_records;
begin
  if me is null then
    raise exception 'No employee record for the current user' using errcode = '42501';
  end if;

  begin
    insert into attendance_records (employee_id, source, check_in_lat, check_in_lng)
    values (me, p_source, p_lat, p_lng)
    returning * into rec;
  exception when unique_violation then
    raise exception 'You have already checked in today' using errcode = '23505';
  end;

  return rec;
end;
$$;

-- ---------------------------------------------------------------------------
-- Geofenced check-in: reject unless within settings.geofence radius.
-- ---------------------------------------------------------------------------
create or replace function check_in_geo(p_lat double precision, p_lng double precision)
returns attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  s        settings%rowtype;
  dist     double precision;
begin
  select * into s from settings where id = true;

  if s.geofence_lat is null or s.geofence_lng is null or s.geofence_radius_m is null then
    raise exception 'Geofence is not configured. Ask a manager to set it in Admin.'
      using errcode = 'P0001';
  end if;
  if p_lat is null or p_lng is null then
    raise exception 'Location unavailable. Enable GPS and try again.' using errcode = 'P0001';
  end if;

  dist := haversine_m(s.geofence_lat, s.geofence_lng, p_lat, p_lng);
  if dist > s.geofence_radius_m then
    raise exception 'You are % m from the showroom (limit % m). Check in on-site.',
      round(dist)::int, s.geofence_radius_m using errcode = 'P0001';
  end if;

  return do_self_check_in('geo', p_lat, p_lng);
end;
$$;

-- ---------------------------------------------------------------------------
-- QR check-in: token must match the current or previous bucket (covers the
-- rotation boundary). Coordinates optional but recorded when present.
-- ---------------------------------------------------------------------------
create or replace function check_in_qr(
  p_token text,
  p_lat   double precision default null,
  p_lng   double precision default null)
returns attendance_records
language plpgsql
security definer
set search_path = public
as $$
declare
  b bigint := current_qr_bucket();
begin
  if p_token is null
     or (p_token <> qr_token_for_bucket(b) and p_token <> qr_token_for_bucket(b - 1)) then
    raise exception 'This QR code has expired. Scan the live code at the showroom.'
      using errcode = 'P0001';
  end if;

  return do_self_check_in('qr', p_lat, p_lng);
end;
$$;

-- Callable by authenticated users; internal guards enforce role/validation.
grant execute on function current_qr_token()                              to authenticated;
grant execute on function check_in_geo(double precision, double precision) to authenticated;
grant execute on function check_in_qr(text, double precision, double precision) to authenticated;