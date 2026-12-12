import {randomUUID} from 'node:crypto';
import {normalizePlace,placeTypes,pitchModifiers,contextsByFamily,typeFor,schemaWithDefaults,schemaDefaults} from './places-core.mjs';
const tableFor=k=>{if(!['places','place_templates'].includes(k))throw Object.assign(Error('place_ui.errors.input'),{status:400});return k;};
const pk=k=>k==='places'?'id':'code';
const missing=()=>Object.assign(Error('place_ui.errors.not_found'),{status:404});
export async function placeCatalog(db){
 const [types,templates,places,items,events,destinations]=await Promise.all([
  db.query('SELECT * FROM public.place_types ORDER BY code'),
  db.query('SELECT * FROM public.place_templates ORDER BY code'),
  db.query('SELECT * FROM public.places ORDER BY id'),
  db.query('SELECT code,name_key,kind,price FROM public.items ORDER BY code'),
  db.query('SELECT code,name_key,probability FROM public.events ORDER BY code'),
  db.query('SELECT id,name_key,american_name,territory_id FROM public.destinations ORDER BY american_name')
 ]);
 // Parameter schemas are a versioned application contract, not executable user input.
 return {types:types.rows.map(t=>({...t,parameter_schema:schemaWithDefaults(typeFor(t.code),schemaDefaults(t.parameter_schema))})),templates:templates.rows,places:places.rows,items:items.rows,events:events.rows,destinations:destinations.rows,pitchModifiers,contextsByFamily};
}
export async function getPlace(db,kind,id){
 const table=tableFor(kind),column=pk(kind),owner=kind==='places'?'place_id':'template_code';
 const {rows}=await db.query('SELECT * FROM public.'+table+' WHERE '+column+'=$1',[id]);
 if(!rows.length)throw missing();
 const items=await db.query('SELECT item_code,selection_weight,price_modifier FROM public.place_items WHERE '+owner+'=$1 ORDER BY item_code',[id]);
 const events=await db.query('SELECT event_code,context_code,selection_mode,selection_weight,probability_override FROM public.place_events WHERE '+owner+'=$1 ORDER BY context_code,event_code',[id]);
 return {...rows[0],items:items.rows.map(i=>({...i,price_modifier:Number(i.price_modifier)})),events:events.rows.map(e=>({...e,probability_override:e.probability_override===null?null:Number(e.probability_override)}))};
}
export async function savePlace(db,kind,input,existingId){
 const table=tableFor(kind),column=pk(kind),owner=kind==='places'?'place_id':'template_code';
 const {record,items,events}=normalizePlace(kind,input,existingId);
 const id=record[column];
 return db.transaction(async c=>{
  if(existingId!==undefined){
   const old=await c.query('SELECT place_type_code FROM public.'+table+' WHERE '+column+'=$1 FOR UPDATE',[id]);
   if(!old.rows.length)throw missing();
   if(old.rows[0].place_type_code!==record.place_type_code)throw Object.assign(Error('place_ui.errors.type_immutable'),{status:400});
   const keys=Object.keys(record).filter(k=>k!==column);
   await c.query('UPDATE public.'+table+' SET '+keys.map((k,i)=>k+'=$'+(i+2)).join(',')+' WHERE '+column+'=$1',[id,...keys.map(k=>record[k])]);
  }else{
   const keys=Object.keys(record);
   await c.query('INSERT INTO public.'+table+'('+keys.join(',')+') VALUES('+keys.map((_,i)=>'$'+(i+1)).join(',')+')',keys.map(k=>record[k]));
  }
  // Match associations by their business key. Preserve identifiers and creation dates on edits.
  await c.query('DELETE FROM public.place_items WHERE '+owner+'=$1 AND NOT (item_code=ANY($2::text[]))',[id,items.map(r=>r.item_code)]);
  for(const r of items){
   await c.query('INSERT INTO public.place_items(id,'+owner+',item_code,selection_weight,price_modifier) VALUES($1,$2,$3,$4,$5) ON CONFLICT('+owner+',item_code) DO UPDATE SET selection_weight=EXCLUDED.selection_weight,price_modifier=EXCLUDED.price_modifier',[randomUUID(),id,r.item_code,r.selection_weight,r.price_modifier]);
  }
  await c.query('DELETE FROM public.place_events AS e WHERE e.'+owner+'=$1 AND NOT EXISTS (SELECT 1 FROM jsonb_to_recordset($2::jsonb) AS x(event_code text,context_code text) WHERE x.event_code=e.event_code AND x.context_code=e.context_code)',[id,JSON.stringify(events)]);
  for(const r of events){
   await c.query('INSERT INTO public.place_events(id,'+owner+',event_code,context_code,selection_mode,selection_weight,probability_override) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT('+owner+',event_code,context_code) DO UPDATE SET selection_mode=EXCLUDED.selection_mode,selection_weight=EXCLUDED.selection_weight,probability_override=EXCLUDED.probability_override',[randomUUID(),id,r.event_code,r.context_code,r.selection_mode,r.selection_weight,r.probability_override]);
  }
  return getPlace(c,kind,id);
 });
}
export async function deletePlace(db,kind,id){
 const table=tableFor(kind),result=await db.query('DELETE FROM public.'+table+' WHERE '+pk(kind)+'=$1',[id]);if(!result.rowCount)throw missing();return {deleted:true};
}

export async function savePlaceDefaults(db,code,input){
 const type=typeFor(code);
 const schema=schemaWithDefaults(type,input?.defaults);
 const result=await db.query('UPDATE public.place_types SET parameter_schema=$2 WHERE code=$1 RETURNING *',[code,schema]);
 if(!result.rows.length)throw missing();
 return result.rows[0];
}
