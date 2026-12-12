import {encodeStructuredCsv} from '../../../admin/data-studio/components/reference-csv.mjs';
const columns={
 place_types:['code','name_key','description_key','family','parameter_schema','created_at'],
 place_templates:['code','place_type_code','name_key','description_key','parameters','created_at','items','events'],
 places:['id','destination_id','place_type_code','template_code','name_key','description_key','illustration_file','parameters','created_at','items','events']
};
const bad=()=>Object.assign(Error('Export établissements invalide'),{status:400});
export async function exportPlacesCsv(db,kind,ids=null){
 if(!Object.hasOwn(columns,kind))throw bad();
 if(ids!==null&&(!Array.isArray(ids)||ids.length>10000||ids.some(id=>typeof id!=='string'||!/^[a-z][a-z0-9_]{0,79}$/.test(id))))throw bad();
 const pk=kind==='places'?'id':'code',owner=kind==='places'?'place_id':'template_code';
 const filter=ids===null?'':' WHERE p.'+pk+'=ANY($1::text[])';
 const associations=kind==='place_types'?'':",COALESCE((SELECT jsonb_agg(to_jsonb(i) ORDER BY i.item_code) FROM public.place_items i WHERE i."+owner+"=p."+pk+"),'[]'::jsonb) AS items,COALESCE((SELECT jsonb_agg(to_jsonb(e) ORDER BY e.context_code,e.event_code) FROM public.place_events e WHERE e."+owner+"=p."+pk+"),'[]'::jsonb) AS events";
 const {rows}=await db.query('SELECT p.*'+associations+' FROM public.'+kind+' p'+filter+' ORDER BY p.'+pk,ids===null?[]:[ids]);
 return encodeStructuredCsv(columns[kind],rows);
}
