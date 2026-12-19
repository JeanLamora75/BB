ALTER TABLE public.players
 ADD COLUMN active_effects jsonb NOT NULL DEFAULT '[]'::jsonb,
 ADD CONSTRAINT players_active_effects_array CHECK (jsonb_typeof(active_effects) = 'array');
