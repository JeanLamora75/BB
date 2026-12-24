-- ARCH-JOU-03: additive, repeatable migration for existing installations.
BEGIN;
ALTER TABLE public.players ADD COLUMN IF NOT EXISTS progression jsonb NOT NULL DEFAULT '{"applied":[],"pending":[]}'::jsonb;
GRANT SELECT (progression), UPDATE (progression), INSERT (progression) ON public.players TO bb_app;
COMMIT;
