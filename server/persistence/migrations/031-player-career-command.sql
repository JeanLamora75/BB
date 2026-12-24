-- ARCH-JOU-09: preserve player history, remove active affiliations atomically.
CREATE FUNCTION bb_game.end_player_career(p_id uuid,p_status text,p_revision timestamptz) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 p public.players%ROWTYPE;
 cid uuid;
 formation jsonb;
 current_lineup jsonb;
 mode text;
BEGIN
 IF p_id IS NULL OR p_status IS NULL OR p_status NOT IN ('retired','dead') THEN RAISE EXCEPTION 'Invalid career end'; END IF;
 SELECT club_id INTO cid FROM public.players WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Player missing'; END IF;
 IF cid IS NOT NULL THEN
  SELECT lineup INTO current_lineup FROM bb_game.clubs WHERE id=cid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Club missing'; END IF;
 END IF;
 SELECT * INTO STRICT p FROM public.players WHERE id=p_id FOR UPDATE;
 IF p_revision IS NULL OR p.updated_at IS DISTINCT FROM p_revision THEN RAISE EXCEPTION 'Player revision changed'; END IF;
 IF p.status=p_status AND p.club_id IS NULL AND p.team_id IS NULL AND NOT p.is_captain THEN
  RETURN jsonb_build_object('player_id',p_id,'status',p_status,'changed',false);
 END IF;
 IF p.club_id IS DISTINCT FROM cid THEN RAISE EXCEPTION 'Player affiliation changed; retry'; END IF;
 IF p.status<>'active' THEN RAISE EXCEPTION 'Player career already ended'; END IF;
 IF current_lineup IS NOT NULL THEN
  FOREACH mode IN ARRAY ARRAY['offensive','defensive'] LOOP
   formation:=current_lineup->mode;
   IF jsonb_typeof(formation->'starters') IS DISTINCT FROM 'array' OR jsonb_typeof(formation->'substitutes') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid club lineup'; END IF;
   formation:=jsonb_set(formation,ARRAY['starters'],(SELECT coalesce(jsonb_agg(item ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(formation->'starters') WITH ORDINALITY AS a(item,ord) WHERE item->>'player_id' IS DISTINCT FROM p_id::text));
   formation:=jsonb_set(formation,ARRAY['substitutes'],(SELECT coalesce(jsonb_agg(item ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(formation->'substitutes') WITH ORDINALITY AS a(item,ord) WHERE item IS DISTINCT FROM to_jsonb(p_id)));
   current_lineup:=jsonb_set(current_lineup,ARRAY[mode],formation);
  END LOOP;
  UPDATE bb_game.clubs SET lineup=current_lineup WHERE id=cid;
 END IF;
 UPDATE public.players SET status=p_status,team_id=NULL,club_id=NULL,is_captain=false,updated_at=clock_timestamp() WHERE id=p_id;
 RETURN jsonb_build_object('player_id',p_id,'status',p_status,'changed',true);
END $$;
REVOKE ALL ON FUNCTION bb_game.end_player_career(uuid,text,timestamptz) FROM PUBLIC;
-- No runtime grant until authorized career-end command is wired.

DROP FUNCTION bb_game.end_player_career(uuid,text);
