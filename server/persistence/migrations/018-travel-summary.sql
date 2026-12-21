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

CREATE FUNCTION bb_game.acknowledge_travel_summary(owner_id uuid, travel_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE club jsonb; narrative jsonb;
BEGIN
 club:=bb_game.lock_travel_club(owner_id);
 IF club IS NULL THEN RETURN NULL; END IF;
 SELECT t.narrative_state INTO narrative FROM bb_game.club_travels t
 WHERE t.club_id=(club->>'id')::uuid AND t.id=travel_id
 AND t.status='completed' AND t.presentation_mode='immersive' FOR UPDATE;
 IF narrative IS NULL THEN RETURN NULL; END IF;
 IF narrative->>'acknowledgedAt' IS NULL THEN
  narrative:=jsonb_set(narrative,'{acknowledgedAt}',to_jsonb(clock_timestamp()));
  UPDATE bb_game.club_travels
  SET resolution_state=jsonb_set(resolution_state,'{narrative}',narrative)
  WHERE id=travel_id;
 END IF;
 RETURN jsonb_build_object('travelId',travel_id,'acknowledgedAt',narrative->'acknowledgedAt');
END $$;
REVOKE ALL ON FUNCTION bb_game.acknowledge_travel_summary(uuid,uuid) FROM PUBLIC;

-- Serialize new travel engagement against summary acknowledgement using the club lock.
CREATE FUNCTION bb_game.guard_unacknowledged_travel() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM 1 FROM bb_game.clubs WHERE id=NEW.club_id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM bb_game.club_travels t
  WHERE t.club_id=NEW.club_id AND t.status='completed'
  AND t.presentation_mode='immersive'
  AND t.narrative_state->>'acknowledgedAt' IS NULL) THEN
  RAISE EXCEPTION 'Previous travel summary must be acknowledged' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_unacknowledged_travel BEFORE INSERT ON bb_game.club_travels
FOR EACH ROW EXECUTE FUNCTION bb_game.guard_unacknowledged_travel();
REVOKE ALL ON FUNCTION bb_game.guard_unacknowledged_travel() FROM PUBLIC;
