import {getResolution,validateResolution,MAX_CASCADE_DEPTH} from '../../src/data-studio/services/resolutions.mjs';
import {readEffects} from '../../src/data-studio/services/simulation.mjs';
import {loadSharedReferences} from '../../scripts/shared-references.mjs';
import {assertSupportedTrainingEffect} from './training-state.mjs';

const invalid=()=>Object.assign(Error('Configuration d’entraînement invalide ou non prise en charge'),{status:409});
const metrics=new Set(['ma','st','ag','av','fatigue','morale','popularity','skills','injuries','status','active','available','has_active_training_bonus']);
export async function loadTrainingConfiguration(db,eventCode){
 const {rows:[event]}=await db.query('SELECT e.code,e.trigger_code,e.condition_code,e.resolution_code,e.probability,e.cooldown_days,e.name_key,t.type AS trigger_type FROM public.events e JOIN public.triggers t ON t.code=e.trigger_code WHERE e.code=$1',[eventCode]);
 if(!event||event.trigger_type!=='training'||event.cooldown_days!==0||Number(event.probability)!==1)throw invalid();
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
 const plans=new Map(), effectMaps=new Map();
 async function visit(code,path=[]){
  if(path.includes(code)||path.length>=MAX_CASCADE_DEPTH)throw invalid();
  let plan=plans.get(code);
  if(!plan){
   plan=validateResolution(await getResolution(db,code));
   const effects=await readEffects(db,[...new Set(plan.outcomes.flatMap(x=>x.effects))]);
   for(const e of effects.values()){
    assertSupportedTrainingEffect(e);
    if(['condition','equipment'].includes(e.modality))throw invalid();
   }
   plans.set(code,plan);effectMaps.set(code,effects);
  }
  for(const next of new Set(plan.outcomes.map(x=>x.next_resolution_code).filter(Boolean)))await visit(next,[...path,code]);
  return plan;
 }
 const catalogue=await loadSharedReferences();
 const lightIds=new Set(['bruise','muscle_cramp','muscle_strain','minor_sprain','muscle_contracture','minor_cut']);
 const lightInjuries=new Map(catalogue.injuries.injuries.filter(i=>lightIds.has(i.id)&&i.severity==='light'&&!i.missNextMatch&&!i.niggle&&!i.terminal&&i.modifier===null&&i.durationMatches===null&&Number.isSafeInteger(i.durationHours)&&i.durationHours>0).map(i=>[i.id,i]));
 if(lightInjuries.size!==6)throw invalid();
 const root=await visit(event.resolution_code);
 if(root.resolution.method!=='dice'||root.resolution.dice_sides!==6)throw invalid();
 // Validate every root face before any random draw. The injury catalogue
 // classification remains a separate activation prerequisite.
 const rootEffects=effectMaps.get(event.resolution_code);
 let metric=null,bonus=null;
 const counts={injury:0,neutral:0,success:0};
 for(const row of root.outcomes){
  const effects=row.effects.map(code=>rootEffects.get(code));
  if(row.face===1){
   counts.injury++;
   if(!row.next_resolution_code||effects.length!==1||effects[0].type!=='medical_unavailability'||effects[0].target!=='character'||effects[0].modality!=='hours')throw invalid();
   const injuryPlan=plans.get(row.next_resolution_code);
   if(injuryPlan.resolution.method!=='weighted'||injuryPlan.outcomes.length!==6)throw invalid();
   const injuryEffects=effectMaps.get(row.next_resolution_code), injuries=new Set();
   const weight=injuryPlan.outcomes[0].weight;
   for(const injury of injuryPlan.outcomes){
    const e=injuryEffects.get(injury.effects[0]);
    if(injury.next_resolution_code||injury.weight!==weight||injury.effects.length!==1||e?.type!=='injury_add'||e.target!=='character'||e.modality!=='instant'||injuries.has(e.reference_code)||!lightInjuries.has(e.reference_code))throw invalid();
    injuries.add(e.reference_code);
   }
  }else if(row.face<=3){
   counts.neutral++;
   if(effects.length||row.next_resolution_code)throw invalid();
  }else{
   const e=effects[0];
   if(row.next_resolution_code||effects.length!==1||e.type!=='stat_delta'||e.target!=='character'||!['ma','st','ag'].includes(e.metric)||Number(e.value)!==1||e.modality!=='matches'||e.duration!==1||(metric!==null&&metric!==e.metric))throw invalid();
   metric=e.metric;bonus=Number(e.value);counts.success++;
  }
 }
 if(links.length!==2||links.some(x=>{
  const e=systematic.get(x.effect_code);
  return e.type!=='stat_delta'||(x.phase==='start'?!(e.target==='team'&&e.metric==='treasury'&&Number(e.value)<0):!(e.target==='character'&&e.metric==='fatigue'&&Number(e.value)>0));
 }))throw invalid();
 const {trigger_type,...definition}=event;
 return {metric,bonus,probabilities:Object.fromEntries(Object.entries(counts).map(([key,count])=>[key,count/root.resolution.dice_sides])),treasuryCost:-Number(systematic.get(links.find(x=>x.phase==='start').effect_code).value),event:{...definition,probability:Number(definition.probability)*100},systematic_effects:links,injuryDurations:Object.fromEntries([...lightInjuries].map(([id,i])=>[id,i.durationHours])),fatigueCost:Number(systematic.get(links.find(x=>x.phase==='end').effect_code).value)};
}
