-- Persistent metadata for the shared event illustration library.
CREATE TABLE public.event_illustrations (
 code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]{0,79}$'),
 name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160),
 category text NOT NULL CHECK (length(trim(category)) BETWEEN 1 AND 80),
 filename text NOT NULL CHECK (filename ~ '^[a-z0-9][a-z0-9-]*[.]webp$'),
 archived boolean NOT NULL DEFAULT false,
 protected boolean NOT NULL DEFAULT false,
 CHECK (code <> 'event_default' OR (protected AND NOT archived))
);
INSERT INTO public.event_illustrations(code,name,category,filename,protected) VALUES
 ('travel_preparation','Préparation du voyage','travel','travel-preparation.webp',false),
 ('travel_normal','Voyage paisible','travel','travel-peaceful.webp',false),
 ('travel_incident','Incident de voyage','travel','travel-incident.webp',false),
 ('travel_merchant','Marchand itinérant','travel','travel-merchant.webp',false),
 ('travel_surprise','Bonne surprise','travel','travel-good-surprise.webp',false),
 ('travel_arrival','Arrivée','travel','travel-arrival.webp',false),
 ('event_default','Illustration de secours','generic','event-fallback.webp',true);
CREATE FUNCTION public.protect_event_illustration() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.protected AND (TG_OP='DELETE' OR NEW.code IS DISTINCT FROM OLD.code OR NOT NEW.protected OR NEW.archived) THEN
  RAISE EXCEPTION 'Protected illustration' USING ERRCODE='23514';
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER protect_event_illustration BEFORE UPDATE OR DELETE ON public.event_illustrations
 FOR EACH ROW EXECUTE FUNCTION public.protect_event_illustration();
