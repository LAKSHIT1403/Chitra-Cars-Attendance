-- Chitra Cars Attendance — lock function EXECUTE to the roles that truly need it.
-- Supabase grants EXECUTE to `anon` and `authenticated` explicitly on functions in
-- the public schema, so revoking from PUBLIC is not enough. Revoke from the named
-- API roles here.
--
-- Internal-only functions (trigger bodies + definer-internal helpers): revoke from
-- BOTH anon and authenticated. Triggers and nested SECURITY DEFINER calls still work
-- — Postgres does not check the API caller's EXECUTE for trigger firing or for a
-- definer function calling another function it owns.

revoke execute on function attendance_before_insert() from anon, authenticated;
revoke execute on function attendance_audit()         from anon, authenticated;
revoke execute on function leave_decision()           from anon, authenticated;
revoke execute on function do_self_check_in(attendance_source, double precision, double precision) from anon, authenticated;
revoke execute on function qr_token_for_bucket(bigint) from anon, authenticated;
revoke execute on function current_qr_bucket()         from anon, authenticated;
revoke execute on function haversine_m(double precision, double precision, double precision, double precision) from anon, authenticated;

-- Signed-in-only: remove anon, keep authenticated (these are the sanctioned RPCs and
-- the helper functions that RLS policies call for signed-in users).
revoke execute on function check_in_geo(double precision, double precision)      from anon;
revoke execute on function check_in_qr(text, double precision, double precision)  from anon;
revoke execute on function current_qr_token()                                    from anon;
revoke execute on function current_employee_id()                                 from anon;
revoke execute on function is_manager()                                          from anon;
