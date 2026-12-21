-- Return only the authenticated club's latest unacknowledged immersive summary.
CREATE FUNCTION bb_game.read_unacknowledged_travel(owner_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE club jsonb; result jsonb;
BEGIN
 club:=bb_game.lock_travel_club(owner_id);
 IF club IS NULL THEN RETURN NULL; END IF;
 SELECT to_jsonb(t) INTO result FROM bb_game.club_travels t
 WHERE t.club_id=(club->>'id')::uuid AND t.status='completed'
 AND t.presentation_mode='immersive'
 AND t.narrative_state->>'acknowledgedAt' IS NULL
 ORDER BY t.completed_at DESC,t.id DESC LIMIT 1;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION bb_game.read_unacknowledged_travel(uuid) FROM PUBLIC;
