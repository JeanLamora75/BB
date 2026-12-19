CREATE FUNCTION bb_game.persist_training(owner_id uuid, player_id uuid, changes jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE cid uuid; p public.players%ROWTYPE; next_treasury integer; n integer;
BEGIN
 cid := (bb_game.lock_training_club(owner_id)->>'id')::uuid;
 IF cid IS NULL OR bb_game.lock_training_player(owner_id,player_id) IS NULL THEN
  RAISE EXCEPTION 'Training ownership invalid';
 END IF;
 IF jsonb_typeof(changes->'player') IS DISTINCT FROM 'object'
 OR jsonb_typeof(changes->'club') IS DISTINCT FROM 'object'
 OR NOT ((changes->'player') ?& ARRAY['ma','st','ag','av','fatigue','morale','reputation','skills','injury_code','active_effects'])
 OR jsonb_typeof(changes->'player'->'active_effects') IS DISTINCT FROM 'array'
 OR jsonb_typeof(changes->'player'->'skills') IS DISTINCT FROM 'array'
 THEN RAISE EXCEPTION 'Training changes invalid'; END IF;
 p := jsonb_populate_record(NULL::public.players,changes->'player');
 next_treasury := (changes->'club'->>'treasury')::integer;
 IF next_treasury IS NULL OR next_treasury<0 OR p.ma IS NULL OR p.st IS NULL OR p.ag IS NULL OR p.av IS NULL
 OR least(p.ma,p.st,p.ag,p.av)<1 OR p.fatigue IS NULL OR p.morale IS NULL OR p.reputation IS NULL
 OR p.fatigue NOT BETWEEN 0 AND 100 OR p.morale NOT BETWEEN 0 AND 100 OR p.reputation NOT BETWEEN 0 AND 100
 THEN RAISE EXCEPTION 'Training values invalid'; END IF;
 UPDATE public.players SET ma=p.ma,st=p.st,ag=p.ag,av=p.av,fatigue=p.fatigue,morale=p.morale,
 reputation=p.reputation,skills=p.skills,injury_code=p.injury_code,active_effects=p.active_effects
 WHERE id=player_id AND club_id=cid;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Training player missing'; END IF;
 UPDATE bb_game.clubs SET treasury=next_treasury WHERE id=cid;
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Training club missing'; END IF;
END $$;
REVOKE ALL ON FUNCTION bb_game.persist_training(uuid,uuid,jsonb) FROM PUBLIC;
-- Execution grant intentionally deferred until the complete command is secured.
