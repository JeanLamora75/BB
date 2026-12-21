import {getResolution,validateResolution,MAX_CASCADE_DEPTH,MAX_CASCADE_EFFECTS} from '../../src/data-studio/services/resolutions.mjs';
import {readEffects} from '../../src/data-studio/services/simulation.mjs';

const invalid=()=>Object.assign(Error('Configuration de voyage absente, ambiguë ou invalide'),{status:409});
export async function loadTravelConfiguration(db,{allowImmersive=false}={}){
 const {rows:events}=await db.query("SELECT e.code,e.trigger_code,e.condition_code,e.resolution_code,e.probability,e.cooldown_days,e.name_key,e.presentation_mode,e.opening_title_key,e.opening_description_key,e.opening_illustration_code,e.closing_title_key,e.closing_description_key,e.closing_illustration_code FROM public.events e JOIN public.triggers t ON t.code=e.trigger_code WHERE t.type='travel'");
 if(events.length!==1)throw invalid();
 const event=events[0];
 const immersive=allowImmersive&&event.presentation_mode==='immersive';
 if(immersive&&['opening_title_key','opening_description_key','opening_illustration_code','closing_title_key','closing_description_key','closing_illustration_code'].some(key=>!event[key]))throw invalid();
 if(Number(event.probability)!==1||event.cooldown_days!==0||event.condition_code!==null)throw invalid();
 const {rows:links}=await db.query('SELECT phase,effect_code FROM public.event_effects WHERE event_code=$1 ORDER BY phase,sort_order',[event.code]);
 if(links.length!==2||links.filter(x=>x.phase==='start').length!==1||links.filter(x=>x.phase==='end').length!==1)throw invalid();
 const systematic=await readEffects(db,[...new Set(links.map(x=>x.effect_code))]);
 const start=systematic.get(links.find(x=>x.phase==='start').effect_code),end=systematic.get(links.find(x=>x.phase==='end').effect_code);
 const instant=e=>e?.type==='stat_delta'&&e.modality==='instant'&&Number.isSafeInteger(e.value)&&e.reference_code===null;
 if(!instant(start)||start.target!=='team'||start.metric!=='treasury'||start.value>0||!instant(end)||end.target!=='all_characters'||end.metric!=='fatigue'||end.value<0)throw invalid();
 const plans=new Map(),effects=new Map(),conditions=new Map();
 let budget=10000;
 async function visit(code,path=[],count=0){
  if(path.includes(code)||path.length>=MAX_CASCADE_DEPTH||--budget<0)throw invalid();
  let plan=plans.get(code);
  if(!plan){
   plan=validateResolution(await getResolution(db,code));plans.set(code,plan);
   const found=await readEffects(db,[...new Set(plan.outcomes.flatMap(x=>x.effects??[]))]);
   for(const [id,e] of found)effects.set(id,e);
  }
  for(const row of plan.outcomes){
   if(--budget<0)throw invalid();
   const nextCount=count+(row.effects??[]).length;
   if(nextCount>MAX_CASCADE_EFFECTS)throw invalid();
   if(row.availability_condition_code&&!conditions.has(row.availability_condition_code)){
    const {rows:[c]}=await db.query('SELECT code,target,metric,operator,value,archived FROM public.conditions WHERE code=$1',[row.availability_condition_code]);
    if(!c||c.archived)throw invalid();conditions.set(c.code,c);
   }
   if(row.next_resolution_code)await visit(row.next_resolution_code,[...path,code],nextCount);
  }
 }
 try{await visit(event.resolution_code);}catch(error){if([400,404,409].includes(error.status))throw invalid();throw error;}
 // Recheck the published graph: an indirect edit to an effect can invalidate a fallback.
 const safeEffect=e=>e&&e.type==='stat_delta'&&e.modality==='instant'&&e.reference_code===null&&Number.isSafeInteger(e.value)&&(
  e.target==='team'&&e.metric==='treasury'&&e.value===0||
  e.target==='all_characters'&&e.metric==='fatigue');
 const memo=new Map(),automaticChoices=new Map();
 function safePlan(id){
  if(memo.has(id))return memo.get(id);
  const plan=plans.get(id);
  if(!plan)return false;
  const safe=row=>!row.availability_condition_code&&(row.effects??[]).every(code=>safeEffect(effects.get(code)))&&(!row.next_resolution_code||safePlan(row.next_resolution_code));
  const fallback=plan.resolution.method==='choice'?plan.outcomes.find(row=>(!immersive||row.code===plan.resolution.automatic_choice_code)&&safe(row)):null;
  if(fallback)automaticChoices.set(id,fallback.code);
  const result=plan.resolution.method==='choice'?!!fallback:plan.outcomes.every(safe);
  memo.set(id,result);return result;
 }
 for(const [id,plan] of plans)if(plan.resolution.method==='choice'&&!safePlan(id))throw invalid();
 const illustrationCatalog=Object.create(null);
 if(immersive){
  const codes=[...new Set(['event_default',event.opening_illustration_code,event.closing_illustration_code,...[...plans.values()].flatMap(plan=>plan.outcomes.map(row=>row.illustration_code).filter(Boolean))])];
  const {rows}=await db.query('SELECT code,filename FROM public.event_illustrations WHERE code=ANY($1::text[])',[codes]);
  if(rows.length!==codes.length)throw invalid();
  for(const row of rows)illustrationCatalog[row.code]=row.filename;
 }
 return {...(immersive?{presentationMode:'immersive',illustrationCatalog}:{}),automaticChoices:Object.fromEntries(automaticChoices),event:{...event,probability:Number(event.probability)},treasuryCost:-start.value,fatigueCost:end.value,startEffects:[start],endEffects:[end],plans:Object.fromEntries(plans),effects:Object.fromEntries(effects),conditions:Object.fromEntries(conditions)};
}
