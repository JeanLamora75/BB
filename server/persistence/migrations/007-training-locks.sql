CREATE FUNCTION bb_game.lock_training_club(owner_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE result jsonb;
BEGIN
 SELECT jsonb_build_object('id',c.id,'treasury',c.treasury) INTO result
 FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE m.account_id=owner_id AND c.initialized_at IS NOT NULL FOR UPDATE OF c;
 RETURN result;
END $$;

CREATE FUNCTION bb_game.lock_training_player(owner_id uuid, player_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE result jsonb;
BEGIN
 PERFORM bb_game.lock_training_club(owner_id);
 SELECT jsonb_build_object('id',p.id,'club_id',p.club_id,'status',p.status,
 'ma',p.ma,'st',p.st,'ag',p.ag,'av',p.av,'fatigue',p.fatigue,'morale',p.morale,
 'reputation',p.reputation,'skills',p.skills,'injury_code',p.injury_code,
 'injury_until',p.injury_until,'active_effects',p.active_effects) INTO result
 FROM public.players p JOIN bb_game.clubs c ON c.id=p.club_id
 JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE p.id=player_id AND m.account_id=owner_id AND c.initialized_at IS NOT NULL
 FOR UPDATE OF p;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION bb_game.lock_training_club(uuid),bb_game.lock_training_player(uuid,uuid) FROM PUBLIC;
