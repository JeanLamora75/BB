BEGIN TRANSACTION READ ONLY;
SELECT count(*) AS player_columns
FROM information_schema.columns WHERE table_schema='public' AND table_name='players';
SELECT CASE
 WHEN portrait_config IS NULL AND portrait_path IS NULL THEN 'none'
 WHEN portrait_config IS NOT NULL AND portrait_path IS NOT NULL THEN 'ambiguous'
 WHEN portrait_config IS NOT NULL THEN 'procedural'
 ELSE 'custom'
 END AS portrait_mode, count(*) AS players
FROM public.players GROUP BY 1 ORDER BY 1;
SELECT id, race_id, gender,
 CASE WHEN portrait_config IS NOT NULL AND portrait_path IS NOT NULL THEN 'ambiguous'
 WHEN portrait_config IS NOT NULL AND jsonb_typeof(portrait_config) <> 'object' THEN 'invalid_config'
 WHEN portrait_path IS NOT NULL AND portrait_path ~* '(^|[/\\\\])cache([/\\\\]|$)' THEN 'suspected_cache_path'
 WHEN portrait_path IS NOT NULL AND btrim(portrait_path) = '' THEN 'empty_path'
 END AS diagnostic
FROM public.players
WHERE (portrait_config IS NOT NULL AND portrait_path IS NOT NULL)
 OR (portrait_config IS NOT NULL AND jsonb_typeof(portrait_config) <> 'object')
 OR (portrait_path IS NOT NULL AND (btrim(portrait_path) = '' OR portrait_path ~* '(^|[/\\\\])cache([/\\\\]|$)'))
ORDER BY id;
ROLLBACK;
