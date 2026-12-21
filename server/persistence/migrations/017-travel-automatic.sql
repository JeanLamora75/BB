-- Claim under the same locks as presence and settlement; never revert to manual.
CREATE FUNCTION bb_game.claim_automatic_travel(owner_id uuid, travel_id uuid, expected_version integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE pending jsonb; narrative jsonb; next_state jsonb; seen timestamptz;
BEGIN
 pending:=bb_game.lock_pending_travel(owner_id);
 IF pending IS NULL OR (pending->>'id')::uuid IS DISTINCT FROM travel_id
 OR pending->>'presentation_mode' IS DISTINCT FROM 'immersive'
 OR (pending->'resolution_state'->>'version')::integer IS DISTINCT FROM expected_version THEN RETURN NULL; END IF;
 narrative:=pending->'resolution_state'->'narrative';
 IF narrative->>'status' IS NULL OR narrative->>'status'='COMPLETED' THEN RETURN NULL; END IF;
 IF narrative->>'executionMode'='automatic' THEN RETURN pending->'resolution_state'; END IF;
 IF narrative->>'executionMode' IS DISTINCT FROM 'manual' THEN RETURN NULL; END IF;
 seen:=(narrative->>'lastSeenAt')::timestamptz;
 IF seen IS NULL OR clock_timestamp()-seen<interval '30 seconds' THEN RETURN NULL; END IF;
 narrative:=jsonb_set(narrative,'{executionMode}','"automatic"'::jsonb);
 narrative:=jsonb_set(narrative,'{version}',to_jsonb((narrative->>'version')::bigint+1));
 next_state:=jsonb_set(pending->'resolution_state','{narrative}',narrative);
 next_state:=jsonb_set(next_state,'{version}',to_jsonb(expected_version+1));
 UPDATE bb_game.club_travels SET resolution_state=next_state WHERE id=travel_id;
 RETURN next_state;
END $$;
REVOKE ALL ON FUNCTION bb_game.claim_automatic_travel(uuid,uuid,integer) FROM PUBLIC;
