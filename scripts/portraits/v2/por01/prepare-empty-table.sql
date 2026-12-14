-- POR01: deployment proposal for a confirmed empty players table.
-- Do not run automatically during startup or on the local database without approval.
BEGIN;
LOCK TABLE public.players IN ACCESS EXCLUSIVE MODE;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM public.players) THEN
   RAISE EXCEPTION 'POR01_EMPTY_TABLE_REQUIRED: audit and explicit migration needed';
 END IF;
 IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='players') <> 44 THEN
   RAISE EXCEPTION 'POR01_SCHEMA_MISMATCH';
 END IF;
END $$;
ALTER TABLE public.players ADD CONSTRAINT por01_exclusive
 CHECK (portrait_config IS NULL OR portrait_path IS NULL);
COMMIT;
