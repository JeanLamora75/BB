ALTER TABLE bb_game.clubs ADD COLUMN command_receipts jsonb NOT NULL DEFAULT '{}'::jsonb,
 ADD CONSTRAINT clubs_command_receipts_object CHECK (jsonb_typeof(command_receipts)='object');

CREATE FUNCTION bb_game.read_command_receipt(owner_id uuid, command_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE receipt jsonb;
BEGIN
 SELECT c.command_receipts->(command_id::text) INTO receipt
 FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE m.account_id=owner_id AND c.initialized_at IS NOT NULL FOR UPDATE OF c;
 RETURN receipt;
END $$;

CREATE FUNCTION bb_game.record_command_receipt(owner_id uuid, command_id uuid, request_hash text, result jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE n integer;
BEGIN
 IF command_id IS NULL OR request_hash IS NULL OR request_hash !~ '^[0-9a-f]{64}$'
 OR jsonb_typeof(result) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid command receipt'; END IF;
 UPDATE bb_game.clubs c SET command_receipts=jsonb_set(c.command_receipts,ARRAY[command_id::text],
 jsonb_build_object('request_hash',request_hash,'result',result,'created_at',clock_timestamp()))
 FROM bb_game.managers m WHERE m.id=c.manager_id AND m.account_id=owner_id
 AND c.initialized_at IS NOT NULL AND NOT (c.command_receipts ? (command_id::text));
 GET DIAGNOSTICS n=ROW_COUNT;
 IF n<>1 THEN RAISE EXCEPTION 'Command already recorded or club missing'; END IF;
END $$;
REVOKE ALL ON FUNCTION bb_game.read_command_receipt(uuid,uuid),bb_game.record_command_receipt(uuid,uuid,text,jsonb) FROM PUBLIC;
-- Runtime execution remains disabled until the command boundary is complete.
