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
 'tactic_id',CASE WHEN attack THEN 'off_balanced' ELSE 'def_wall' END,
 'starters',coalesce(jsonb_agg(jsonb_build_object('player_id',id,'cell',cells[n::int]) ORDER BY n) FILTER (WHERE n<=11),'[]'),
 'substitutes',coalesce(jsonb_agg(id ORDER BY n) FILTER (WHERE n>11),'[]'))
 FROM ranked CROSS JOIN positions
$$;

UPDATE bb_game.clubs
 SET lineup=jsonb_set(lineup,'{offensive,tactic_id}','"off_balanced"'::jsonb,true)
 WHERE jsonb_typeof(lineup->'offensive')='object'
 AND jsonb_typeof(lineup->'offensive'->'starters')='array'
 AND jsonb_typeof(lineup->'offensive'->'substitutes')='array'
 AND NOT (lineup->'offensive' ? 'tactic_id');
UPDATE bb_game.clubs
 SET lineup=jsonb_set(lineup,'{defensive,tactic_id}','"def_wall"'::jsonb,true)
 WHERE jsonb_typeof(lineup->'defensive')='object'
 AND jsonb_typeof(lineup->'defensive'->'starters')='array'
 AND jsonb_typeof(lineup->'defensive'->'substitutes')='array'
 AND NOT (lineup->'defensive' ? 'tactic_id');
