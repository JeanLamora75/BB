CREATE FUNCTION bb_game.settle_commerce_event_treasury(owner_id uuid, delta integer)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE balance numeric;
BEGIN
 IF delta IS NULL THEN RAISE EXCEPTION 'Invalid treasury adjustment'; END IF;
 UPDATE bb_game.clubs c SET treasury=c.treasury+delta
 FROM bb_game.managers m
 WHERE m.id=c.manager_id AND m.account_id=owner_id AND c.initialized_at IS NOT NULL
 AND c.treasury+delta>=0
 RETURNING c.treasury INTO balance;
 IF NOT FOUND THEN RAISE EXCEPTION 'Treasury adjustment unavailable'; END IF;
 RETURN balance;
END $$;
REVOKE ALL ON FUNCTION bb_game.settle_commerce_event_treasury(uuid,integer) FROM PUBLIC;
