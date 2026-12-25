CREATE FUNCTION bb_game.last_place_event_occurrences(owner_id uuid, event_codes text[]) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_object_agg(event_code,last_at),'{}'::jsonb)
 FROM (
  SELECT e.value->>'eventCode' AS event_code,max((r.value->>'created_at')::timestamptz) AS last_at
  FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id
  CROSS JOIN LATERAL jsonb_each(c.command_receipts) r
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(r.value->'result'->'events')='array' THEN r.value->'result'->'events' ELSE '[]'::jsonb END) e
  WHERE m.account_id=owner_id AND c.initialized_at IS NOT NULL
  AND e.value->>'eventCode'=ANY(event_codes)
  GROUP BY e.value->>'eventCode'
 ) occurrences;
$$;
REVOKE ALL ON FUNCTION bb_game.last_place_event_occurrences(uuid,text[]) FROM PUBLIC;
