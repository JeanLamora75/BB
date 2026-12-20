CREATE FUNCTION bb_game.lock_travel_club(owner_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result jsonb;
BEGIN
 SELECT jsonb_build_object('id',c.id,'treasury',c.treasury,'current_destination_id',c.current_destination_id)
 INTO result FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE m.account_id=owner_id AND c.initialized_at IS NOT NULL FOR UPDATE OF c;
 RETURN result;
END $$;

CREATE FUNCTION bb_game.lock_travel_roster(owner_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE club jsonb; result jsonb;
BEGIN
 club:=bb_game.lock_travel_club(owner_id);
 IF club IS NULL THEN RAISE EXCEPTION 'Club unavailable'; END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY p.id),'[]'::jsonb) INTO result
 FROM (SELECT id,club_id,fatigue FROM public.players WHERE club_id=(club->>'id')::uuid ORDER BY id FOR UPDATE) p;
 RETURN result;
END $$;

CREATE FUNCTION bb_game.lock_pending_travel(owner_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE club jsonb; result jsonb;
BEGIN
 club:=bb_game.lock_travel_club(owner_id);
 IF club IS NULL THEN RAISE EXCEPTION 'Club unavailable'; END IF;
 SELECT to_jsonb(t) INTO result FROM bb_game.club_travels t
 WHERE t.club_id=(club->>'id')::uuid AND t.status='pending_choice' FOR UPDATE;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION bb_game.lock_travel_club(uuid),bb_game.lock_travel_roster(uuid),bb_game.lock_pending_travel(uuid) FROM PUBLIC;
