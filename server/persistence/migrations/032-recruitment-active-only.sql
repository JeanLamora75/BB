CREATE OR REPLACE FUNCTION bb_game.settle_recruitment(owner_id uuid, player_id uuid, expected_race text, expected_price integer, rate numeric, bonus numeric) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE c bb_game.clubs%ROWTYPE; p public.players%ROWTYPE; roster_count integer;
BEGIN
 SELECT cl.* INTO c FROM bb_game.clubs cl JOIN bb_game.managers m ON m.id=cl.manager_id
 WHERE m.account_id=owner_id AND cl.initialized_at IS NOT NULL FOR UPDATE OF cl;
 IF NOT FOUND THEN RAISE EXCEPTION 'Club introuvable'; END IF;
 SELECT * INTO p FROM public.players WHERE id=player_id FOR UPDATE;
 IF NOT FOUND OR p.status IS DISTINCT FROM 'active' OR p.club_id IS NOT NULL OR p.team_id IS NOT NULL THEN RAISE EXCEPTION 'Offre indisponible'; END IF;
 IF p.race_id IS DISTINCT FROM expected_race OR c.race_id IS DISTINCT FROM expected_race THEN RAISE EXCEPTION 'Race incompatible'; END IF;
 IF expected_price IS NULL OR expected_price<0 OR p.value IS DISTINCT FROM expected_price THEN RAISE EXCEPTION 'Prix modifie'; END IF;
 SELECT count(*) INTO roster_count FROM public.players WHERE club_id=c.id AND status='active';
 IF roster_count>=20 THEN RAISE EXCEPTION 'Effectif maximal atteint'; END IF;
 IF c.treasury IS NULL OR c.treasury<expected_price THEN RAISE EXCEPTION 'Tresorerie insuffisante'; END IF;
 UPDATE public.players SET club_id=c.id,salary=COALESCE(salary,bb_game.expected_payroll_salary(value,reputation,rate,bonus)),updated_at=clock_timestamp() WHERE id=player_id RETURNING * INTO p;
 UPDATE bb_game.clubs SET treasury=treasury-expected_price WHERE id=c.id;
 RETURN jsonb_build_object('playerId',p.id,'clubId',c.id,'raceId',p.race_id,'price',expected_price,'salary',p.salary,'treasury',c.treasury-expected_price,'rosterCount',roster_count+1);
END $$;
REVOKE ALL ON FUNCTION bb_game.settle_recruitment(uuid,uuid,text,integer,numeric,numeric) FROM PUBLIC;

