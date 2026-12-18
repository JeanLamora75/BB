ALTER TABLE bb_game.clubs ADD COLUMN IF NOT EXISTS lineup jsonb;

CREATE OR REPLACE FUNCTION bb_game.initial_lineup(cid uuid, attack boolean) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
 WITH ranked AS (
 SELECT id, row_number() OVER (ORDER BY
 CASE WHEN attack THEN ag ELSE st END DESC,
 CASE WHEN attack THEN ma ELSE av END DESC, id) AS n
 FROM public.players WHERE club_id=cid AND status='active'
 ), positions AS (
 SELECT ARRAY[142,194,246,88,296,140,244,86,294,190,186] AS cells
 )
 SELECT jsonb_build_object(
 'starters',coalesce(jsonb_agg(jsonb_build_object('player_id',id,'cell',cells[n::int]) ORDER BY n) FILTER (WHERE n<=11),'[]'),
 'substitutes',coalesce(jsonb_agg(id ORDER BY n) FILTER (WHERE n>11),'[]'))
 FROM ranked CROSS JOIN positions
$$;
CREATE OR REPLACE FUNCTION bb_game.initialize_lineup() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
 IF NEW.initialized_at IS NOT NULL AND NEW.lineup IS NULL THEN
  NEW.lineup := jsonb_build_object('offensive',bb_game.initial_lineup(NEW.id,true),'defensive',bb_game.initial_lineup(NEW.id,false));
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS clubs_initialize_lineup ON bb_game.clubs;
CREATE TRIGGER clubs_initialize_lineup BEFORE UPDATE OF initialized_at ON bb_game.clubs
 FOR EACH ROW EXECUTE FUNCTION bb_game.initialize_lineup();
UPDATE bb_game.clubs SET lineup=jsonb_build_object('offensive',bb_game.initial_lineup(id,true),'defensive',bb_game.initial_lineup(id,false))
 WHERE initialized_at IS NOT NULL AND lineup IS NULL;

CREATE OR REPLACE FUNCTION bb_game.save_lineup(owner_id uuid, previous jsonb, next_lineup jsonb) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE cid uuid; current_lineup jsonb; formation jsonb; ids uuid[]; roster uuid[];
BEGIN
 SELECT c.id,c.lineup INTO cid,current_lineup FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
 WHERE m.account_id=owner_id AND c.initialized_at IS NOT NULL FOR UPDATE OF c;
 IF cid IS NULL OR current_lineup IS DISTINCT FROM previous THEN RETURN false; END IF;
 PERFORM id FROM public.players WHERE club_id=cid FOR SHARE;
 SELECT coalesce(array_agg(id ORDER BY id),'{}') INTO roster FROM public.players WHERE club_id=cid AND status='active';
 IF jsonb_typeof(next_lineup) IS DISTINCT FROM 'object' OR NOT (next_lineup ?& ARRAY['offensive','defensive']) OR next_lineup - ARRAY['offensive','defensive'] <> '{}' THEN RAISE EXCEPTION 'Invalid lineup'; END IF;
 FOR formation IN SELECT value FROM jsonb_each(next_lineup) LOOP
  IF jsonb_typeof(formation->'starters') IS DISTINCT FROM 'array' OR jsonb_typeof(formation->'substitutes') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid lineup'; END IF;
  SELECT coalesce(array_agg(id ORDER BY id),'{}') INTO ids FROM (
   SELECT (p->>'player_id')::uuid AS id FROM jsonb_array_elements(formation->'starters') p
   UNION ALL SELECT value::uuid FROM jsonb_array_elements_text(formation->'substitutes')
  ) s;
  IF ids IS DISTINCT FROM roster THEN RAISE EXCEPTION 'Invalid roster'; END IF;
 END LOOP;
 UPDATE bb_game.clubs SET lineup=next_lineup WHERE id=cid;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION bb_game.initial_lineup(uuid,boolean),bb_game.initialize_lineup(),bb_game.save_lineup(uuid,jsonb,jsonb) FROM PUBLIC;
