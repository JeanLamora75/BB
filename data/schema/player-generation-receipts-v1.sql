-- Apply only after backup and explicit authorization, as bb_owner on bb_test then bb.
BEGIN;
SET LOCAL lock_timeout='5s';
SELECT pg_advisory_xact_lock(55433,5);
DO $$ BEGIN
 IF current_database() NOT IN ('bb','bb_test') OR current_user <> 'bb_owner'
 OR (SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database()) <> 'bb_owner'
 OR to_regclass('public.players') IS NULL THEN RAISE EXCEPTION 'GEN receipt migration identity or prerequisite invalid'; END IF;
END $$;
CREATE TABLE public.player_generation_receipts (
 id uuid PRIMARY KEY,
 token_hash text NOT NULL CHECK (token_hash ~ '^[0-9a-f]{64}$'),
 digest text NOT NULL CHECK (digest ~ '^[0-9a-f]{64}$'),
 player_ids uuid[] NOT NULL CHECK (cardinality(player_ids) BETWEEN 1 AND 1000 AND array_ndims(player_ids)=1 AND array_position(player_ids,NULL) IS NULL),
 created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
REVOKE ALL ON public.player_generation_receipts FROM PUBLIC,bb_app,bb_test;
DO $$ BEGIN
 IF current_database()='bb' THEN GRANT SELECT,INSERT ON public.player_generation_receipts TO bb_app;
 ELSE GRANT SELECT,INSERT ON public.player_generation_receipts TO bb_test; END IF;
END $$;
COMMIT;
