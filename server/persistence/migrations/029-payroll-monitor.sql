CREATE FUNCTION bb_game.list_due_payroll(p_hours integer) RETURNS TABLE(club_id uuid)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT c.id FROM bb_game.clubs c WHERE c.initialized_at IS NOT NULL AND p_hours>0
 AND COALESCE((c.command_receipts->'payroll'->>'next_due_at')::timestamptz,c.initialized_at+make_interval(hours=>p_hours))<=statement_timestamp()
 ORDER BY c.id
$$;
REVOKE ALL ON FUNCTION bb_game.list_due_payroll(integer) FROM PUBLIC;
