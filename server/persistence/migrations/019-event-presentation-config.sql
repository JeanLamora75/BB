-- Additive presentation configuration; historical events remain legacy.
ALTER TABLE public.events
 ADD COLUMN presentation_mode text NOT NULL DEFAULT 'legacy' CHECK (presentation_mode IN ('legacy','immersive')),
 ADD COLUMN opening_title_key text,
 ADD COLUMN opening_description_key text,
 ADD COLUMN opening_illustration_code text,
 ADD COLUMN closing_title_key text,
 ADD COLUMN closing_description_key text,
 ADD COLUMN closing_illustration_code text;
ALTER TABLE public.outcomes
 ADD COLUMN narrative_mode text NOT NULL DEFAULT 'narrative' CHECK (narrative_mode IN ('narrative','silent')),
 ADD COLUMN illustration_code text;
ALTER TABLE public.resolutions
 ADD COLUMN automatic_choice_code text;
-- Graph membership, unconditional/free defaults and illustration references
-- are validated by the configuration service before immersive activation.
