\set ON_ERROR_STOP on
BEGIN READ ONLY;
DO $$
DECLARE n bigint;
BEGIN
 SELECT count(*) INTO n FROM public.players WHERE status IN ('retired','dead') AND (club_id IS NOT NULL OR team_id IS NOT NULL OR is_captain);
 IF n>0 THEN RAISE EXCEPTION 'Ended careers still affiliated: %',n; END IF;
 SELECT count(*) INTO n FROM public.players WHERE xp<0 OR reputation NOT BETWEEN 0 AND 100 OR morale NOT BETWEEN 0 AND 100 OR salary<0;
 IF n>0 THEN RAISE EXCEPTION 'Invalid career counters or economic values: %',n; END IF;
 SELECT count(*) INTO n FROM public.players WHERE jsonb_typeof(progression) IS DISTINCT FROM 'object' OR jsonb_typeof(progression->'applied') IS DISTINCT FROM 'array' OR jsonb_typeof(progression->'pending') IS DISTINCT FROM 'array';
 IF n>0 THEN RAISE EXCEPTION 'Invalid progression JSON structure: %',n; END IF;
 SELECT count(*) INTO n FROM public.players WHERE jsonb_array_length(progression->'applied')+jsonb_array_length(progression->'pending')>6;
 IF n>0 THEN RAISE EXCEPTION 'More than six progression levels: %',n; END IF;
 SELECT count(*) INTO n FROM bb_game.clubs c CROSS JOIN LATERAL jsonb_each(c.lineup) f(mode,formation)
 CROSS JOIN LATERAL (SELECT x->>'player_id' AS pid FROM jsonb_array_elements(f.formation->'starters') x UNION ALL SELECT x FROM jsonb_array_elements_text(f.formation->'substitutes') x) selected
 JOIN public.players p ON p.id::text=selected.pid WHERE f.mode IN ('offensive','defensive') AND p.status IN ('retired','dead');
 IF n>0 THEN RAISE EXCEPTION 'Ended careers remain in lineups: %',n; END IF;
 SELECT count(*) INTO n FROM public.players WHERE status='active' AND club_id IS NOT NULL AND salary IS NULL;
 IF n>0 THEN RAISE WARNING 'Active contracted players without salary: %',n; END IF;
 RAISE NOTICE 'PASS: career integrity checks';
END $$;
ROLLBACK;
