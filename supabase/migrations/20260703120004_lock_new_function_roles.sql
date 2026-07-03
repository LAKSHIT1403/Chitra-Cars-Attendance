-- Chitra Cars Attendance — lock roles on the V2 functions.
-- Supabase's default privileges GRANT EXECUTE directly to `anon` (and
-- `authenticated`) on every newly created function, so `revoke ... from public`
-- is a no-op against those direct grants (see security advisor 0028). Mirror the
-- check-in RPCs' end state:
--   * self-service punches + leaderboard: authenticated only, never anon
--   * internal helper + trigger fn: no anon/authenticated at all
revoke all on function check_out(double precision, double precision) from anon;
revoke all on function start_break()                                 from anon;
revoke all on function end_break()                                   from anon;
revoke all on function sales_leaderboard(int, int)                   from anon;

revoke all on function my_today_record()      from anon, authenticated;
revoke all on function leave_request_notice() from anon, authenticated;
