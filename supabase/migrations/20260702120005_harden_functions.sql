-- Chitra Cars Attendance — function hardening (resolves security advisors)
-- 1. Give haversine_m a fixed search_path (was role-mutable).
-- 2. Revoke REST/EXECUTE on internal-only functions so they can never be called
--    directly via PostgREST (/rpc/...). Triggers and SECURITY DEFINER callers are
--    unaffected — the EXECUTE check for a nested call is against the definer, not
--    the API caller. Only the three check-in RPCs stay callable by authenticated
--    users; the RLS helpers stay callable by authenticated (policies need them).

alter function haversine_m(double precision, double precision, double precision, double precision)
  set search_path = '';

-- Internal-only: trigger bodies and definer-internal helpers. Nobody calls these via the API.
revoke all on function attendance_before_insert() from public;
revoke all on function attendance_audit()         from public;
revoke all on function leave_decision()           from public;
revoke all on function do_self_check_in(attendance_source, double precision, double precision) from public;
revoke all on function qr_token_for_bucket(bigint) from public;
revoke all on function current_qr_bucket()         from public;
revoke all on function haversine_m(double precision, double precision, double precision, double precision) from public;

-- REST-exposed check-in RPCs + QR display: authenticated only, never anon.
revoke all on function check_in_geo(double precision, double precision)          from public;
revoke all on function check_in_qr(text, double precision, double precision)      from public;
revoke all on function current_qr_token()                                        from public;
grant execute on function check_in_geo(double precision, double precision)        to authenticated;
grant execute on function check_in_qr(text, double precision, double precision)    to authenticated;
grant execute on function current_qr_token()                                      to authenticated;

-- RLS helper functions: authenticated only (evaluated inside policies for signed-in users).
revoke all on function current_employee_id() from public;
revoke all on function is_manager()          from public;
grant execute on function current_employee_id() to authenticated;
grant execute on function is_manager()          to authenticated;
