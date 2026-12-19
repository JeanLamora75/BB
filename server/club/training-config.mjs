import {getResolution,MAX_CASCADE_DEPTH} from '../../src/data-studio/services/resolutions.mjs';
import {readEffects} from '../../src/data-studio/services/simulation.mjs';
import {assertSupportedTrainingEffect} from './training-state.mjs';

const invalid=()=>Object.assign(Error('Configuration d’entraînement invalide ou non prise en charge'),{status:409});
const metrics=new Set(['ma','st','ag','av','fatigue','morale','popularity','skills','injuries','status','active','available','has_active_training_bonus']);
export async function loadTrainingConfiguration(db,eventCode){
 const {rows:[event]}=await db.query('SELECT e.*,t.type AS trigger_type FROM public.events e JOIN public.triggers t ON t.code=e.trigger_code WHERE e.code=$1',[eventCode]);
 if(!event||event.trigger_type!=='training'||event.cooldown_days!==0)throw invalid();
 if(event.condition_code!==null){
  const {rows:[c]}=await db.query('SELECT target,metric,archived FROM public.conditions WHERE code=$1',[event.condition_code]);
  if(!c||c.archived||!(c.target==='character'&&metrics.has(c.metric)||c.target==='team'&&c.metric==='treasury'))throw invalid();
 }
 const {rows:links}=await db.query('SELECT phase,effect_code FROM public.event_effects WHERE event_code=$1 ORDER BY phase,sort_order',[eventCode]);
 const systematic=await readEffects(db,[...new Set(links.map(x=>x.effect_code))]);
 for(const link of links){
  const e=systematic.get(link.effect_code);
  assertSupportedTrainingEffect(e);
  if(e.modality!=='instant'||!['start','end'].includes(link.phase))throw invalid();
 }
 if(!links.some(x=>{const e=systematic.get(x.effect_code);return x.phase==='start'&&e.target==='team'&&e.metric==='treasury'&&Number(e.value)<0;})||
 !links.some(x=>{const e=systematic.get(x.effect_code);return x.phase==='end'&&e.target==='character'&&e.metric==='fatigue'&&Number(e.value)>0;}))throw invalid();
 const plans=new Map();
 async function visit(code,path=[]){
  if(path.includes(code)||path.length>=MAX_CASCADE_DEPTH)throw invalid();
  let plan=plans.get(code);
  if(!plan){
   plan=await getResolution(db,code);
   const effects=await readEffects(db,[...new Set(plan.outcomes.flatMap(x=>x.effects))]);
   for(const e of effects.values()){
    assertSupportedTrainingEffect(e);
    if(['condition','equipment'].includes(e.modality))throw invalid();
   }
   plans.set(code,plan);
  }
  for(const next of new Set(plan.outcomes.map(x=>x.next_resolution_code).filter(Boolean)))await visit(next,[...path,code]);
  return plan;
 }
 const root=await visit(event.resolution_code);
 if(root.resolution.method!=='dice'||root.resolution.dice_sides!==6)throw invalid();
 const {trigger_type,...definition}=event;
 return {event:{...definition,probability:Number(definition.probability)},systematic_effects:links};
}
