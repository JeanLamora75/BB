CREATE FUNCTION bb_game.settle_tavern_service(owner_id uuid, place_id text, price integer, treasury_delta integer, roster_morale jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE cid uuid; balance integer; destination text;
BEGIN
 SELECT c.id,c.treasury,c.current_destination_id INTO STRICT cid,balance,destination
 FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE m.account_id=owner_id AND c.initialized_at IS NOT NULL FOR UPDATE OF c;
 IF NOT EXISTS(SELECT 1 FROM public.places p WHERE p.id=place_id AND p.destination_id=destination AND p.place_type_code='tavern')
 OR price IS NULL OR price<0 OR balance<price OR treasury_delta IS NULL
 OR balance::bigint-price+treasury_delta NOT BETWEEN 0 AND 2147483647
 OR jsonb_typeof(roster_morale) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid tavern settlement'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_each(roster_morale) f WHERE jsonb_typeof(f.value)<>'number' OR NOT EXISTS(SELECT 1 FROM public.players p WHERE p.club_id=cid AND p.status='active' AND p.id::text=f.key))
 OR EXISTS(SELECT 1 FROM jsonb_each_text(roster_morale) f WHERE f.value !~ '^[0-9]{1,3}$' OR f.value::integer NOT BETWEEN 0 AND 100)
 THEN RAISE EXCEPTION 'Invalid morale'; END IF;
 UPDATE public.players p SET morale=f.value::integer,updated_at=clock_timestamp()
 FROM jsonb_each_text(roster_morale) f WHERE p.club_id=cid AND p.status='active' AND p.id::text=f.key;
 UPDATE bb_game.clubs SET treasury=treasury-price+treasury_delta WHERE id=cid RETURNING treasury INTO balance;
 RETURN balance;
END $$;
REVOKE ALL ON FUNCTION bb_game.settle_tavern_service(uuid,text,integer,integer,jsonb) FROM PUBLIC;
