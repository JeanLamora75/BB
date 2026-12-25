-- Internal settlement primitive. Caller must authorize the offer and compute its price.
-- Deliberately not executable by runtime roles until a validated offer boundary exists.
CREATE FUNCTION bb_game.settle_item_purchase(owner_id uuid, requested_item text, quantity integer, total_price integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE c bb_game.clubs%ROWTYPE; item public.items%ROWTYPE; inv jsonb; old_count bigint; instance jsonb;
BEGIN
 IF quantity IS NULL OR quantity < 1 OR total_price IS NULL OR total_price < 0 THEN
  RAISE EXCEPTION 'Invalid purchase';
 END IF;
 SELECT cl.* INTO c FROM bb_game.clubs cl JOIN bb_game.managers m ON m.id=cl.manager_id
 WHERE m.account_id=owner_id AND cl.initialized_at IS NOT NULL FOR UPDATE OF cl;
 IF NOT FOUND THEN RAISE EXCEPTION 'Club unavailable'; END IF;
 IF c.treasury IS NULL OR c.treasury < total_price THEN RAISE EXCEPTION 'Insufficient treasury'; END IF;
 SELECT * INTO item FROM public.items WHERE code=requested_item FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Item unavailable'; END IF;
 inv := c.inventory;
 IF item.kind='consumable' THEN
  old_count := coalesce((inv->'consumables'->>item.code)::bigint,0);
  IF old_count < 0 OR old_count+quantity > 2147483647 THEN RAISE EXCEPTION 'Invalid inventory quantity'; END IF;
  inv := jsonb_set(inv,ARRAY['consumables',item.code],to_jsonb(old_count+quantity),true);
 ELSIF item.kind='equipment' THEN
  IF quantity<>1 THEN RAISE EXCEPTION 'One equipment instance per purchase'; END IF;
  instance := jsonb_build_object('id',gen_random_uuid(),'item_code',item.code,'resolution_code',item.resolution_code,'initial_outcome_code',NULL,'applied_delta',NULL,'equipped',false);
  inv := jsonb_set(inv,ARRAY['equipment'],(inv->'equipment')||jsonb_build_array(instance));
 ELSE RAISE EXCEPTION 'Invalid item kind';
 END IF;
 UPDATE bb_game.clubs SET inventory=inv,treasury=c.treasury-total_price WHERE id=c.id;
 RETURN jsonb_build_object('itemCode',item.code,'quantity',quantity,'price',total_price,'treasury',c.treasury-total_price,'instance',instance);
END $$;
REVOKE ALL ON FUNCTION bb_game.settle_item_purchase(uuid,text,integer,integer) FROM PUBLIC;
