-- Run only against the isolated CI database.
\set ON_ERROR_STOP on
BEGIN;
CREATE TABLE public.destinations(id text PRIMARY KEY);
\ir ../../../../data/schema/players-v1.sql
INSERT INTO public.players(id,first_name,race_id,position_id,gender,age,ma,st,ag,av,value,portrait_config,portrait_path)
VALUES ('00000000-0000-0000-0000-000000000001','Test','human','test','male',20,6,3,3,8,1,'{"legacy":true}','assets/portraits/custom/test.png');
CREATE TEMP TABLE before_por01 AS SELECT * FROM public.players;
DO $$ BEGIN
 IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='players') <> 44 THEN RAISE EXCEPTION 'column count'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.players WHERE portrait_config IS NOT NULL AND portrait_path IS NOT NULL) THEN RAISE EXCEPTION 'audit fixture missing'; END IF;
END $$;
SAVEPOINT migration;
-- An explicit operator choice on a synthetic fixture only; not a production conversion.
UPDATE public.players SET portrait_config=NULL WHERE id='00000000-0000-0000-0000-000000000001';
ALTER TABLE public.players ADD CONSTRAINT por01_exclusive CHECK (portrait_config IS NULL OR portrait_path IS NULL);
DO $$ BEGIN
 BEGIN
 UPDATE public.players SET portrait_config='{"legacy":true}';
 RAISE EXCEPTION 'ambiguity accepted';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
END $$;
ROLLBACK TO migration;
DO $$ BEGIN
 IF EXISTS (SELECT * FROM public.players EXCEPT SELECT * FROM before_por01) OR EXISTS (SELECT * FROM before_por01 EXCEPT SELECT * FROM public.players) THEN RAISE EXCEPTION 'rollback mismatch'; END IF;
END $$;
ROLLBACK;
\echo POR01_SQL_ROLLBACK_OK
