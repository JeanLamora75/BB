import {getResolution,validateResolution,MAX_CASCADE_DEPTH,MAX_CASCADE_EFFECTS} from '../../src/data-studio/services/resolutions.mjs';
import {readEffects} from '../../src/data-studio/services/simulation.mjs';
const invalid=()=>Object.assign(Error('Configuration événementielle invalide'),{status:409});
export async function readPlaceEventCandidates(db,{placeId,templateCode,context}){
 const {rows}=await db.query('SELECT pe.place_id,pe.template_code,pe.event_code,pe.context_code,pe.selection_mode,pe.selection_weight,pe.probability_override,e.trigger_code,e.condition_code,e.resolution_code,e.probability,e.cooldown_days,e.presentation_mode,e.name_key,e.opening_title_key,e.opening_description_key,e.opening_illustration_code,e.closing_title_key,e.closing_description_key,e.closing_illustration_code,t.type AS trigger_type FROM public.place_events pe JOIN public.events e ON e.code=pe.event_code JOIN public.triggers t ON t.code=e.trigger_code WHERE (pe.place_id=$1 OR pe.template_code=$2) AND pe.context_code=$3 ORDER BY pe.event_code',[placeId,templateCode,context]);
 // Event probability is stored as a fraction; place overrides are percentages.
 const normalized=rows.map(row=>({...row,probability:Number(row.probability)*100}));
 return {templateEvents:normalized.filter(row=>row.place_id===null),placeEvents:normalized.filter(row=>row.place_id===placeId)};
}
export async function loadPlaceEventConfiguration(db,event){
 const {rows:links}=await db.query('SELECT phase,effect_code FROM public.event_effects WHERE event_code=$1 ORDER BY phase,sort_order',[event.event_code]);
 const effects=await readEffects(db,[...new Set(links.map(row=>row.effect_code))]);
 const plans=new Map(),conditions=new Map();
 let budget=10000;
 async function condition(code){
  if(!code||conditions.has(code))return;
  const {rows:[row]}=await db.query('SELECT code,target,metric,operator,value,archived FROM public.conditions WHERE code=$1',[code]);
  if(!row||row.archived)throw invalid();
  conditions.set(code,row);
 }
 await condition(event.condition_code);
 async function visit(code,path=[],count=0){
  if(path.includes(code)||path.length>=MAX_CASCADE_DEPTH||--budget<0)throw invalid();
  let plan=plans.get(code);
  if(!plan){
   plan=validateResolution(await getResolution(db,code));plans.set(code,plan);
   const found=await readEffects(db,[...new Set(plan.outcomes.flatMap(row=>row.effects??[]))]);
   for(const [id,effect] of found)effects.set(id,effect);
  }
  for(const row of plan.outcomes){
   if(--budget<0)throw invalid();
   const next=count+(row.effects??[]).length;
   if(next>MAX_CASCADE_EFFECTS)throw invalid();
   await condition(row.availability_condition_code);
   if(row.next_resolution_code)await visit(row.next_resolution_code,[...path,code],next);
  }
 }
 if(event.resolution_code)await visit(event.resolution_code);
 for(const effect of effects.values())await condition(effect.duration_condition_code);
 return {event,startEffects:links.filter(row=>row.phase==='start').map(row=>effects.get(row.effect_code)),endEffects:links.filter(row=>row.phase==='end').map(row=>effects.get(row.effect_code)),plans:Object.fromEntries(plans),effects:Object.fromEntries(effects),conditions:Object.fromEntries(conditions)};
}
