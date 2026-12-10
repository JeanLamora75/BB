-- New fictional state on the existing qualification team. Legacy sessions remain untouched.
ALTER TABLE public.sim_teams ADD COLUMN IF NOT EXISTS domain_state jsonb;
DO $lab$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='public.sim_teams'::regclass AND conname='sim_teams_domain_state_object') THEN
 ALTER TABLE public.sim_teams ADD CONSTRAINT sim_teams_domain_state_object CHECK (domain_state IS NULL OR jsonb_typeof(domain_state)='object');
 END IF;
END $lab$;
