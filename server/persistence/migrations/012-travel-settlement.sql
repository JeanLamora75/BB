-- Internal settlement functions; called only inside the server command transaction.
CREATE FUNCTION bb_game.start_club_travel(owner_id uuid, travel_id uuid, destination text, config jsonb, initial_state jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE club jsonb; cid uuid; cost integer;
BEGIN
 club:=bb_game.lock_travel_club(owner_id);
 IF club IS NULL THEN RAISE EXCEPTION 'Club unavailable'; END IF;
 cid:=(club->>'id')::uuid;
 cost:=(config->>'treasuryCost')::integer;
 IF cost IS NULL OR cost<0 OR destination IS NULL OR destination=club->>'current_destination_id'
 OR (club->>'treasury')::integer<cost OR jsonb_typeof(initial_state) IS DISTINCT FROM 'object'
 OR initial_state->>'version' IS DISTINCT FROM '0' THEN RAISE EXCEPTION 'Invalid travel start'; END IF;
 INSERT INTO bb_game.club_travels(id,club_id,origin_destination_id,destination_id,event_code,status,configuration_snapshot,resolution_state)
 VALUES(travel_id,cid,club->>'current_destination_id',destination,config->'event'->>'code','pending_choice',config,initial_state);
 UPDATE bb_game.clubs SET treasury=treasury-cost WHERE id=cid;
END $$;

CREATE FUNCTION bb_game.settle_club_travel(owner_id uuid, travel_id uuid, expected_version integer, next_state jsonb, treasury_delta integer, roster_fatigue jsonb, final_result jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE club jsonb; pending jsonb; cid uuid; n integer;
BEGIN
 club:=bb_game.lock_travel_club(owner_id);
 IF club IS NULL THEN RAISE EXCEPTION 'Club unavailable'; END IF;
 cid:=(club->>'id')::uuid;
 PERFORM bb_game.lock_travel_roster(owner_id);
 pending:=bb_game.lock_pending_travel(owner_id);
 IF pending IS NULL OR (pending->>'id')::uuid IS DISTINCT FROM travel_id
 OR (pending->'resolution_state'->>'version')::integer IS DISTINCT FROM expected_version
 OR expected_version IS NULL OR expected_version<0
 OR (next_state->>'version')::integer IS DISTINCT FROM expected_version+1
 OR pending->>'origin_destination_id' IS DISTINCT FROM club->>'current_destination_id'
 OR treasury_delta IS NULL OR (club->>'treasury')::bigint+treasury_delta NOT BETWEEN 0 AND 2147483647
 OR jsonb_typeof(roster_fatigue) IS DISTINCT FROM 'object'
 OR jsonb_typeof(next_state) IS DISTINCT FROM 'object'
 OR (final_result IS NOT NULL AND jsonb_typeof(final_result) IS DISTINCT FROM 'object')
 THEN RAISE EXCEPTION 'Invalid travel settlement'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_each(roster_fatigue) f WHERE jsonb_typeof(f.value)<>'number' OR NOT EXISTS(SELECT 1 FROM public.players p WHERE p.club_id=cid AND p.id::text=f.key))
 THEN RAISE EXCEPTION 'Invalid travel roster'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_each_text(roster_fatigue) f WHERE f.value !~ '^[0-9]{1,3}$' OR f.value::integer NOT BETWEEN 0 AND 100)
 THEN RAISE EXCEPTION 'Invalid fatigue'; END IF;
 UPDATE public.players p SET fatigue=f.value::integer FROM jsonb_each_text(roster_fatigue) f WHERE p.club_id=cid AND p.id::text=f.key;
 UPDATE bb_game.clubs SET treasury=treasury+treasury_delta,
 current_destination_id=CASE WHEN final_result IS NULL THEN current_destination_id ELSE pending->>'destination_id' END WHERE id=cid;
 UPDATE bb_game.club_travels SET resolution_state=next_state,
 status=CASE WHEN final_result IS NULL THEN 'pending_choice' ELSE 'completed' END,
 result=final_result,completed_at=CASE WHEN final_result IS NULL THEN NULL ELSE clock_timestamp() END
 WHERE id=travel_id AND club_id=cid AND status='pending_choice';
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Travel settlement conflict'; END IF;
END $$;
REVOKE ALL ON FUNCTION bb_game.start_club_travel(uuid,uuid,text,jsonb,jsonb),bb_game.settle_club_travel(uuid,uuid,integer,jsonb,integer,jsonb,jsonb) FROM PUBLIC;
