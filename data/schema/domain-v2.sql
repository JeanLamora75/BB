-- Preserve incompatible definitions and associations for explicit repair.
DO $domain$
DECLARE k record;
BEGIN
 IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='effects' AND column_name='modality') THEN RETURN; END IF;
 ALTER TABLE public.conditions ADD COLUMN target text NOT NULL DEFAULT 'character', ADD COLUMN archived boolean NOT NULL DEFAULT false;
 ALTER TABLE public.conditions DROP CONSTRAINT IF EXISTS conditions_operator_check;
 ALTER TABLE public.conditions ADD CONSTRAINT conditions_operator_v2 CHECK (operator IN ('eq','ne','lt','lte','gt','gte','contains','not_contains'));
 UPDATE public.conditions SET target='team' WHERE metric='treasury';
 UPDATE public.conditions SET metric='st' WHERE metric='strength';
 UPDATE public.conditions SET metric='popularity' WHERE metric='reputation';
 UPDATE public.conditions SET archived=true WHERE metric NOT IN ('eligible','active','tavern_accessible','in_match','st','popularity','treasury')
   OR (metric IN ('eligible','active','tavern_accessible','in_match') AND (jsonb_typeof(value)<>'boolean' OR operator NOT IN ('eq','ne')))
   OR (metric IN ('st','popularity','treasury') AND jsonb_typeof(value)<>'number');
 UPDATE public.conditions SET archived=true WHERE CASE WHEN metric IN ('st','popularity','treasury') AND jsonb_typeof(value)='number' THEN
  (value::text)::numeric <> trunc((value::text)::numeric) OR abs((value::text)::numeric)>9007199254740991 OR (metric='popularity' AND (value::text)::numeric NOT BETWEEN 0 AND 100) OR (metric='treasury' AND (value::text)::numeric<0) ELSE false END;
 FOR k IN SELECT conname FROM pg_constraint WHERE conrelid='public.effects'::regclass AND contype='c' AND (pg_get_constraintdef(oid) LIKE '%health_delta%' OR pg_get_constraintdef(oid) LIKE '%treasury_delta%' OR pg_get_constraintdef(oid) LIKE '%strength_delta%' OR conname='effects_target_check') LOOP
  EXECUTE format('ALTER TABLE public.effects DROP CONSTRAINT %I',k.conname);
 END LOOP;
 ALTER TABLE public.effects ADD COLUMN metric text, ADD COLUMN reference_code text, ADD COLUMN modality text, ADD COLUMN duration integer, ADD COLUMN duration_condition_code text REFERENCES public.conditions(code), ADD COLUMN archived boolean NOT NULL DEFAULT false;
 ALTER TABLE public.effects ALTER COLUMN value DROP NOT NULL;
 UPDATE public.effects SET archived=true WHERE type NOT IN ('strength_delta','reputation_delta','treasury_delta');
 UPDATE public.effects SET metric=CASE type WHEN 'strength_delta' THEN 'st' WHEN 'reputation_delta' THEN 'popularity' ELSE 'treasury' END,
   modality=CASE WHEN duration_matches IS NOT NULL THEN 'matches' WHEN type='strength_delta' THEN 'permanent' ELSE 'instant' END, duration=duration_matches
 WHERE NOT archived;
 UPDATE public.effects e SET modality='equipment' WHERE NOT archived AND type='strength_delta' AND duration_matches IS NULL
 AND EXISTS(SELECT 1 FROM public.outcome_effects oe JOIN public.outcomes o ON o.code=oe.outcome_code JOIN public.items i ON i.resolution_code=o.resolution_code WHERE oe.effect_code=e.code AND i.kind='equipment')
 AND NOT EXISTS(SELECT 1 FROM public.outcome_effects oe JOIN public.outcomes o ON o.code=oe.outcome_code LEFT JOIN public.items i ON i.resolution_code=o.resolution_code AND i.kind='equipment' WHERE oe.effect_code=e.code AND (i.code IS NULL OR EXISTS(SELECT 1 FROM public.items x WHERE x.resolution_code=o.resolution_code AND x.kind<>'equipment') OR EXISTS(SELECT 1 FROM public.events x WHERE x.resolution_code=o.resolution_code)))
 AND NOT EXISTS(SELECT 1 FROM public.objective_rewards q WHERE q.effect_code=e.code);
 -- No automatic choice for ambiguous durationless strength.
 UPDATE public.effects SET archived=true WHERE NOT archived AND type='strength_delta' AND duration_matches IS NULL AND modality<>'equipment';
 UPDATE public.effects SET type='stat_delta' WHERE NOT archived;
 ALTER TABLE public.effects ADD CONSTRAINT effects_domain_v2 CHECK (archived OR (type IN ('stat_delta','injury_add','injury_remove','skill_add','skill_remove','item_add','item_remove','medical_unavailability') AND target IN ('character','coach','team','all_characters') AND (target<>'all_characters' OR (type='stat_delta' AND metric IS NOT NULL AND metric IN ('fatigue','morale') AND modality='instant' AND value IS NOT NULL AND reference_code IS NULL)) AND modality IS NOT NULL AND modality IN ('instant','permanent','matches','days','hours','equipment','condition') AND ((modality IN ('matches','days','hours') AND duration IS NOT NULL AND duration>0) OR (modality NOT IN ('matches','days','hours') AND duration IS NULL)) AND (type<>'medical_unavailability' OR (target='character' AND modality='hours' AND metric IS NULL AND reference_code IS NULL AND value IS NULL)) AND ((modality='condition')=(duration_condition_code IS NOT NULL))));
 ALTER TABLE public.objectives ADD COLUMN target text NOT NULL DEFAULT 'team', ADD COLUMN period text NOT NULL DEFAULT 'match', ADD COLUMN period_matches integer;
 UPDATE public.objectives SET period='career' WHERE scope='team';
 ALTER TABLE public.objectives ALTER COLUMN scope SET DEFAULT 'match';
 ALTER TABLE public.objectives ADD CONSTRAINT objectives_domain_v2 CHECK(target IN ('character','coach','team') AND period IN ('match','matches','career') AND ((period='matches' AND period_matches IS NOT NULL AND period_matches>0) OR (period<>'matches' AND period_matches IS NULL)));
END $domain$;

-- ENT05.4: upgrade existing v2 databases as well as fresh installations.
DO $hours$
BEGIN
 ALTER TABLE public.effects DROP CONSTRAINT IF EXISTS effects_domain_v2;
 ALTER TABLE public.effects ADD CONSTRAINT effects_domain_v2 CHECK (archived OR (type IN ('stat_delta','injury_add','injury_remove','skill_add','skill_remove','item_add','item_remove','medical_unavailability') AND target IN ('character','coach','team','all_characters') AND (target<>'all_characters' OR (type='stat_delta' AND metric IS NOT NULL AND metric IN ('fatigue','morale') AND modality='instant' AND value IS NOT NULL AND reference_code IS NULL)) AND modality IS NOT NULL AND modality IN ('instant','permanent','matches','days','hours','equipment','condition') AND ((modality IN ('matches','days','hours') AND duration IS NOT NULL AND duration>0) OR (modality NOT IN ('matches','days','hours') AND duration IS NULL)) AND (type<>'medical_unavailability' OR (target='character' AND modality='hours' AND metric IS NULL AND reference_code IS NULL AND value IS NULL)) AND ((modality='condition')=(duration_condition_code IS NOT NULL))));
END $hours$;

-- Upgrade existing databases before installing guards that depend on these structures.
ALTER TABLE public.triggers DROP CONSTRAINT IF EXISTS triggers_type_check;
ALTER TABLE public.triggers ADD CONSTRAINT triggers_type_check CHECK (type IN ('daily','consume','equip','match_validated','training','travel'));
ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS next_resolution_code text REFERENCES public.resolutions(code);
CREATE TABLE IF NOT EXISTS public.event_effects (
  event_code text NOT NULL REFERENCES public.events(code),
  effect_code text NOT NULL REFERENCES public.effects(code),
  phase text NOT NULL CHECK (phase IN ('start','end')),
  sort_order integer NOT NULL CHECK (sort_order >= 0),
  PRIMARY KEY(event_code,phase,effect_code),
  UNIQUE(event_code,phase,sort_order)
);

-- ENT05.5: preserve the validity of systematic effect associations.
CREATE OR REPLACE FUNCTION public.guard_systematic_effect_update() RETURNS trigger LANGUAGE plpgsql AS $guard$
BEGIN
 IF (NEW.archived OR NEW.modality IS DISTINCT FROM 'instant') AND EXISTS
 (SELECT 1 FROM public.event_effects WHERE effect_code=OLD.code) THEN
  RAISE EXCEPTION 'Effet systématique utilisé par un événement' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $guard$;
DROP TRIGGER IF EXISTS guard_systematic_effect_update ON public.effects;
CREATE TRIGGER guard_systematic_effect_update BEFORE UPDATE OF archived,modality ON public.effects
 FOR EACH ROW EXECUTE FUNCTION public.guard_systematic_effect_update();
CREATE OR REPLACE FUNCTION public.guard_systematic_effect_link() RETURNS trigger LANGUAGE plpgsql AS $guard$
BEGIN
 PERFORM 1 FROM public.effects WHERE code=NEW.effect_code AND NOT archived AND modality='instant' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Effet systématique incompatible' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $guard$;
DROP TRIGGER IF EXISTS guard_systematic_effect_link ON public.event_effects;
CREATE TRIGGER guard_systematic_effect_link BEFORE INSERT OR UPDATE OF effect_code ON public.event_effects
 FOR EACH ROW EXECUTE FUNCTION public.guard_systematic_effect_link();
