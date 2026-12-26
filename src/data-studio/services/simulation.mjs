import {validateRecord,domain} from './references.mjs';
import {drawResolution,validateResolution,getResolution,MAX_CASCADE_DEPTH,MAX_CASCADE_EFFECTS} from './resolutions.mjs';
import {evaluateCondition} from './events.mjs';
const bad=m=>Object.assign(Error(m),{status:400});
const bounded=n=>Number.isSafeInteger(n)&&Math.abs(n)<=2147483647;
const gauges=['popularity','fatigue','morale','coach_popularity'];
const attrs=['ma','st','ag','av'];
const numbers=[...attrs,...gauges,'treasury'];
const code=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{0,79}$/.test(s);
export const initialState=()=>({ma:4,st:4,ag:2,av:9,popularity:10,fatigue:50,morale:70,coach_popularity:10,treasury:1000,injuries:[],skills:[],inventory:{},active:[]});
const copy=x=>structuredClone(x);
export function validateState(input){
 if(!input||!numbers.every(k=>bounded(input[k]))||gauges.some(k=>input[k]<0||input[k]>100)||attrs.some(k=>input[k]<1)||input.treasury<0||!Array.isArray(input.active)||input.active.length>1000)throw bad('État fictif invalide');
 const s=Object.fromEntries(numbers.map(k=>[k,input[k]]));
 for(const [key,catalog] of [['injuries',domain.injuries],['skills',domain.skills]]){
  if(!Array.isArray(input[key])||input[key].some(k=>!Object.hasOwn(catalog,k)))throw bad('Référence fictive invalide');
  s[key]=[...input[key]];if(key==='skills'&&new Set(s[key]).size!==s[key].length)throw bad('Compétence dupliquée');
 }
 if(!input.inventory||typeof input.inventory!=='object'||Array.isArray(input.inventory)||Object.entries(input.inventory).some(([k,v])=>!code(k)||!bounded(v)||v<0))throw bad('Inventaire fictif invalide');
 s.inventory=Object.fromEntries(Object.entries(input.inventory));
 if(input.roster!==undefined){
  if(!Array.isArray(input.roster)||input.roster.some(p=>!p||typeof p.id!=='string'||!p.id||!Number.isSafeInteger(p.fatigue)||p.fatigue<0||p.fatigue>100)||input.roster.some(p=>p.morale!==undefined&&(!Number.isSafeInteger(p.morale)||p.morale<0||p.morale>100))||new Set(input.roster.map(p=>p.id)).size!==input.roster.length)throw bad('Effectif fictif invalide');
  s.roster=input.roster.map(p=>({id:p.id,fatigue:p.fatigue,...(p.morale!==undefined?{morale:p.morale}:{})}));
 }
 s.active=input.active.map(a=>{
  if(!a||!code(a.code)||!['matches','days','hours','equipment','condition'].includes(a.modality)||!['stat_delta','skill_add','skill_remove','medical_unavailability'].includes(a.type)||!['character','coach','team'].includes(a.target))throw bad('Modificateur invalide');
  if(['matches','days'].includes(a.modality)?!bounded(a.remaining)||a.remaining<1:a.remaining!==null)throw bad('Durée invalide');
  if(a.modality==='hours'&&(!Number.isFinite(Date.parse(a.expires_at))||a.remaining!==null))throw bad('Échéance horaire invalide');
  if(a.type==='medical_unavailability'){if(a.target!=='character'||a.modality!=='hours')throw bad('Indisponibilité incompatible');}
  else if(a.type==='stat_delta'?!domain.modifiable[a.target]?.includes(a.metric)||!bounded(a.delta):a.target!=='character'||!Object.hasOwn(domain.skills,a.reference_code))throw bad('Modificateur incompatible');
  if(a.modality==='condition'&&!code(a.condition_code))throw bad('Condition de maintien requise');
  if(a.modality==='equipment'&&!code(a.source))throw bad('Source équipement requise');
  return {...a};
 });
 if(s.active.filter(isTrainingBonus).length>1)throw bad('Bonus d’entraînement multiples');
 return s;
}
export function isTrainingBonus(a){return a.origin==='training'&&a.target==='character'&&a.type==='stat_delta'&&['st','ag','ma'].includes(a.metric)&&a.delta>0;}
export function statKey(e){return e.target==='coach'?'coach_popularity':e.metric;}
export function snapshot(input,now=Date.now()){
 const s=copy(input),effective=Object.fromEntries(numbers.map(k=>[k,s[k]]));let skills=[...s.skills];
 s.active=s.active.filter(a=>a.modality!=='hours'||Date.parse(a.expires_at)>now);
 for(const a of s.active){
  if(a.type==='medical_unavailability')continue;
  if(a.type==='stat_delta'){const k=statKey(a);effective[k]+=a.delta;}
  else if(a.type==='skill_add'){if(!skills.includes(a.reference_code))skills.push(a.reference_code);}
  else skills=skills.filter(k=>k!==a.reference_code);
 }
 for(const k of numbers){
  if(!bounded(effective[k]))throw bad('Valeur effective hors limites');
  if(gauges.includes(k))effective[k]=Math.max(0,Math.min(100,effective[k]));
  if(attrs.includes(k))effective[k]=Math.max(1,effective[k]);
 }
 return {...s,effective,effective_skills:skills,strength:effective.st,medically_unavailable:s.active.some(a=>a.type==='medical_unavailability')};
}
export function strength(s){return snapshot(s).effective.st;}
export function applyEffects(input,effects,{source=null,origin=null,conditionResults={},now=Date.now(),singleCharacterFallback=false}={}){
 const s=validateState(input),before=snapshot(s,now),trace=[];
 s.active=[...before.active];
 for(const raw of effects){
  const e=validateRecord('effects',raw);
  if(e.target==='all_characters'){
   if(!Array.isArray(s.roster)){
    if(!singleCharacterFallback)throw bad('Effectif fictif requis pour un effet collectif');
    const metric=e.metric;
    if(e.type!=='stat_delta'||e.modality!=='instant'||!['fatigue','morale'].includes(metric))throw bad('Effet collectif incompatible');
    const previous=s[metric];s[metric]=Math.max(0,Math.min(100,previous+e.value));
    trace.push({code:e.code,key:metric,target:'all_characters',before:previous,after:s[metric],temporary:false,modality:e.modality,duration:e.duration});
    continue;
   }
   const metric=e.metric;
   if(e.type!=='stat_delta'||e.modality!=='instant'||!['fatigue','morale'].includes(metric)||s.roster.some(p=>!Number.isSafeInteger(p[metric])))throw bad('Effet collectif incompatible');
   for(const p of s.roster){const previous=p[metric];p[metric]=Math.max(0,Math.min(100,previous+e.value));trace.push({code:e.code,key:metric,target:'all_characters',character_id:p.id,before:previous,after:p[metric],temporary:false,modality:e.modality,duration:e.duration});}
   continue;
  }
  const old=snapshot(s,now),temporary=['matches','days','hours','equipment','condition'].includes(e.modality);
  let key=e.type==='medical_unavailability'?'medically_unavailable':e.type==='stat_delta'?statKey(e):e.type.startsWith('injury_')?'injuries':e.type.startsWith('skill_')?'skills':'inventory';
  if(temporary){
   if(e.modality==='equipment'&&!code(source))throw bad('Effet lié à un équipement : source requise');
   if(e.modality==='condition'){
    if(typeof conditionResults[e.duration_condition_code]!=='boolean')throw bad('Condition de maintien fictive non renseignée');
    if(!conditionResults[e.duration_condition_code]){trace.push({code:e.code,key,skipped:true});continue;}
   }
   if(s.active.length>=1000)throw bad('Trop de modificateurs');
   if(isTrainingBonus({...e,origin,delta:e.value})&&s.active.some(isTrainingBonus))throw bad('Bonus d’entraînement déjà actif');
   s.active.push({code:e.code,type:e.type,target:e.target,metric:e.metric,reference_code:e.reference_code,delta:e.value,modality:e.modality,remaining:e.modality==='hours'?null:e.duration,...(e.modality==='hours'?{expires_at:new Date(now+e.duration*3600000).toISOString()}:{}),source,origin,condition_code:e.duration_condition_code});
  }else if(e.type==='stat_delta'){
   let n=s[key]+e.value;if(gauges.includes(key))n=Math.max(0,Math.min(100,n));if(attrs.includes(key))n=Math.max(1,n);
   if(key==='treasury'&&n<0)throw bad('Trésorerie insuffisante : '+s[key]+' PO disponibles, '+Math.abs(e.value)+' PO nécessaires');if(!bounded(n))throw bad('Valeur fictive hors limites');s[key]=n;
  }else if(e.type==='injury_add')s.injuries.push(e.reference_code);
  else if(e.type==='injury_remove'){const i=s.injuries.indexOf(e.reference_code);if(i<0)throw bad('Blessure absente');s.injuries.splice(i,1);}
  else if(e.type==='skill_add'){if(!s.skills.includes(e.reference_code))s.skills.push(e.reference_code);}
  else if(e.type==='skill_remove')s.skills=s.skills.filter(k=>k!==e.reference_code);
  else {const n=(s.inventory[e.reference_code]??0)+(e.type==='item_add'?e.value:-e.value);if(!bounded(n)||n<0)throw bad('Stock insuffisant');s.inventory[e.reference_code]=n;}
  const next=snapshot(s,now),value=x=>key==='medically_unavailable'?x.medically_unavailable:key==='skills'?x.effective_skills:key==='injuries'||key==='inventory'?x[key]:x.effective[key];
  trace.push({code:e.code,key,before:value(old),after:value(next),temporary,modality:e.modality,duration:e.duration});
 }
 return {before,after:snapshot(s,now),trace};
}
export function advance(input,unit='matches',conditionResults={},now=Date.now()){
 const s=validateState(input),before=snapshot(s,now),trace=[];
 s.active=s.active.filter(a=>{if(a.modality==='hours'&&Date.parse(a.expires_at)<=now){trace.push({code:a.code,expired:true});return false;}return true;});
 if(!['matches','days','hours','condition'].includes(unit))throw bad('Unité fictive invalide');
 s.active=s.active.flatMap(a=>{
  if(a.modality!==unit||unit==='hours')return [a];
  if(unit==='condition'&&typeof conditionResults[a.condition_code]!=='boolean')throw bad('Condition de maintien non renseignée');
  const next=unit==='condition'?a:{...a,remaining:a.remaining-1};
  if(unit==='condition'?!conditionResults[a.condition_code]:next.remaining===0){trace.push({code:a.code,expired:true});return [];}
  return [next];
 });
 return {before,after:snapshot(s,now),trace};
}
export function advanceMatch(input){return advance(input);}
export const effectColumns='code,type,target,metric,reference_code,value,modality,duration,duration_condition_code';
export async function readEffects(db,ids){
 const {rows}=ids.length?await db.query('SELECT '+effectColumns+' FROM public.effects WHERE code=ANY($1::text[]) AND NOT archived',[ids]):{rows:[]};
 if(rows.length!==ids.length)throw bad('Effet référencé inconnu ou archivé');return new Map(rows.map(x=>[x.code,x]));
}
// A trusted server caller may supply an immutable configuration snapshot.
async function resolutionFrom(db,id,catalog){
 if(!catalog)return getResolution(db,id);
 if(!Object.hasOwn(catalog.plans,id))throw bad('Résolution absente de la configuration figée');
 return catalog.plans[id];
}
async function effectsFrom(db,ids,catalog){
 if(!catalog)return readEffects(db,ids);
 return new Map(ids.map(id=>{
  if(!Object.hasOwn(catalog.effects,id))throw bad('Effet absent de la configuration figée');
  return [id,catalog.effects[id]];
 }));
}
export async function simulateResolution(db,input,{now=Date.now(),catalog=null,singleCharacterFallback=false}={}){
 return runResolution(db,input,{now,catalog,singleCharacterFallback});
}
// Continuation and state must come from the trusted caller, not an unverified game request.
export async function resumeResolution(db,input,continuation,choiceCode,{now=Date.now(),catalog=null,singleCharacterFallback=false}={}){
 if(!continuation||!code(continuation.resolution_code)||!Array.isArray(continuation.visited)||continuation.visited.some(x=>!code(x))||new Set(continuation.visited).size!==continuation.visited.length||continuation.visited.length>=MAX_CASCADE_DEPTH||!Number.isSafeInteger(continuation.effect_count)||continuation.effect_count<0||continuation.effect_count>MAX_CASCADE_EFFECTS||!code(choiceCode))throw bad('Continuation invalide');
 const plan=validateResolution(await resolutionFrom(db,continuation.resolution_code,catalog));
 if(plan.resolution.method!=='choice')throw bad('Continuation non interactive');
 return runResolution(db,{...input,...plan,forcedCode:null},{now,continuation,choiceCode,catalog,singleCharacterFallback});
}
export function isDeferredTravelRecovery(effect){
 return effect?.type==='stat_delta'&&effect.modality==='instant'&&effect.target==='all_characters'&&effect.metric==='fatigue'&&effect.value<0;
}
function immediateEffects(input,effects){
 return input.deferTravelRecovery===true&&input.context?.trigger==='travel'?effects.filter(e=>!isDeferredTravelRecovery(e)):effects;
}
async function runResolution(db,input,{now,continuation=null,choiceCode=null,catalog=null,singleCharacterFallback=false}){
 const before=snapshot(validateState(input.state),now),trace=[],cascade=[],deferredEffects=[],visited=new Set(continuation?.visited??[]);
 let state=before,plan=validateResolution(input),count=continuation?.effect_count??0,first=null;
 const startDepth=visited.size+1;
 for(let depth=startDepth;;depth++){
  if(depth>MAX_CASCADE_DEPTH||visited.has(plan.resolution.code))throw bad('Cascade cyclique ou trop profonde');
  visited.add(plan.resolution.code);
  const ids=[...new Set(plan.outcomes.flatMap(x=>x.effects??[]))],byCode=await effectsFrom(db,ids,catalog);
  let outcome;
  if(plan.resolution.method==='choice'){
   const choices=await availableChoices(db,{...input,...plan,state},{now,visited:[...visited].slice(0,-1),count,catalog,singleCharacterFallback});
   if(!choices.some(x=>x.available))throw bad('Aucun choix disponible');
   if(choiceCode===null)return {outcome:first,before,after:state,trace,cascade,status:'pending_choice',choices,...(input.deferTravelRecovery===true?{deferredEffects}:{}),continuation:{resolution_code:plan.resolution.code,visited:[...visited].slice(0,-1),effect_count:count}};
   const selected=choices.find(x=>x.code===choiceCode&&x.available);
   if(!selected)throw bad('Choix inconnu ou indisponible');
   outcome=plan.outcomes.find(x=>x.code===selected.code);choiceCode=null;
  }else{
   if(input.context?.trigger==='travel'||continuation){
    const forced=depth===1?input.forcedCode??null:null;
    const candidate=forced===null?plan:{...plan,outcomes:plan.outcomes.filter(x=>x.code===forced)};
    const branches=await evaluateBranches(db,candidate,{...input,state},{now,visited:[...visited].slice(0,-1),count,budget:{remaining:10000},catalog,singleCharacterFallback});
    if(!branches.length)throw bad('Résultat forcé inconnu');
    const unavailable=branches.find(x=>!x.available);
    if(unavailable)throw bad('Résolution automatique indisponible'+(unavailable.face!=null?' (face '+unavailable.face+')':'')+' : '+(unavailable.reason??'issue inaccessible'));
   }
   outcome=drawResolution(plan,depth===1?input.forcedCode??null:null);
  }
  if(first===null)first=outcome;
  count+=(outcome.effects??[]).length;
  if(count>MAX_CASCADE_EFFECTS)throw bad('Trop d’effets dans la cascade');
  const selectedEffects=(outcome.effects??[]).map(id=>byCode.get(id));
  if(input.deferTravelRecovery===true&&input.context?.trigger==='travel')deferredEffects.push(...selectedEffects.filter(isDeferredTravelRecovery));
  const applied=applyEffects(state,immediateEffects(input,selectedEffects),{source:input.source??null,origin:input.origin??null,conditionResults:input.conditionResults??{},now,singleCharacterFallback});
  state=applied.after;trace.push(...applied.trace);
  cascade.push({resolution_code:plan.resolution.code,outcome_code:outcome.code,face:outcome.face,weight:outcome.weight,effects:applied.trace,...(input.presentationMode==='immersive'?{presentation:{titleKey:outcome.name_key??null,descriptionKey:outcome.description_key??null,illustrationCode:outcome.illustration_code??null,narrativeMode:outcome.narrative_mode??'narrative'}}:{})});
  if(!outcome.next_resolution_code)break;
  plan=validateResolution(await resolutionFrom(db,outcome.next_resolution_code,catalog));
 }
 return {outcome:first,before,after:state,trace,cascade,...(input.deferTravelRecovery===true?{deferredEffects}:{})};
}

 // Evaluate choices against a copy of the current state; never apply effects here.
export async function availableChoices(db,input,{now=Date.now(),visited=[],count=0,budget={remaining:10000},catalog=null,singleCharacterFallback=false}={}){
 const plan=validateResolution(input);
 if(plan.resolution.method!=='choice')throw bad('Résolution non interactive');
 return evaluateBranches(db,plan,input,{now,visited,count,budget,catalog,singleCharacterFallback});
}
// Read-only preflight: same branch evaluation as execution, without drawing.
export async function checkResolutionAvailability(db,input,{now=Date.now(),catalog=null}={}){
 const plan=validateResolution(input);
 const branches=await evaluateBranches(db,plan,input,{now,visited:[],count:0,budget:{remaining:10000},catalog});
 const available=plan.resolution.method==='choice'?branches.some(x=>x.available):branches.every(x=>x.available);
 return {available,reason:available?null:branches.find(x=>!x.available)?.reason??'Aucune issue accessible'};
}
async function evaluateBranches(db,plan,input,{now,visited,count,budget,catalog,singleCharacterFallback=false}){
 if(visited.includes(plan.resolution.code)||visited.length>=MAX_CASCADE_DEPTH)throw bad('Cascade cyclique ou trop profonde');
 const nextVisited=[...visited,plan.resolution.code];
 const state=snapshot(validateState(input.state),now);
 const ids=[...new Set(plan.outcomes.flatMap(x=>x.effects??[]))];
 const effects=await effectsFrom(db,ids,catalog);
 const result=[];
 for(const row of plan.outcomes){
  if(--budget.remaining<0)throw bad('Cascade trop complexe à évaluer');
  const nextCount=count+(row.effects??[]).length;
  if(nextCount>MAX_CASCADE_EFFECTS)throw bad('Trop d’effets dans la cascade');
  let available=true,reason=null;
  if(row.availability_condition_code){
   const found=catalog?{rows:Object.hasOwn(catalog.conditions,row.availability_condition_code)?[catalog.conditions[row.availability_condition_code]]:[]}:await db.query('SELECT target,metric,operator,value,archived FROM public.conditions WHERE code=$1',[row.availability_condition_code]);
   if(!found.rows.length||found.rows[0].archived)throw bad('Condition de choix inconnue ou archivée');
   if(!evaluateCondition(found.rows[0],input.context??{},state)){available=false;reason='Condition de disponibilité non satisfaite';}
  }
  let after;
  if(available){
   try{after=applyEffects(state,immediateEffects(input,(row.effects??[]).map(id=>effects.get(id))),{source:input.source??null,origin:input.origin??null,conditionResults:input.conditionResults??{},now,singleCharacterFallback}).after;}
   catch(e){if(e.status!==400)throw e;available=false;reason=e.message;}
  }
  if(available&&row.next_resolution_code){
   const child=validateResolution(await resolutionFrom(db,row.next_resolution_code,catalog));
   const branches=await evaluateBranches(db,child,{...input,state:after},{now,visited:nextVisited,count:nextCount,budget,catalog,singleCharacterFallback});
   available=child.resolution.method==='choice'?branches.some(x=>x.available):branches.every(x=>x.available);
   if(!available)reason='Résolution secondaire indisponible : '+(branches.find(x=>!x.available)?.reason??'aucune issue accessible');
  }
  result.push({...row,available,reason,...(input.presentationMode==='immersive'?{presentationEffects:(row.effects??[]).map(id=>{const effect=effects.get(id);return {code:id,type:effect.type,target:effect.target,metric:effect.metric,value:effect.value,modality:effect.modality};}),automaticDefault:plan.resolution.automatic_choice_code===row.code}:{})});
 }
 return result;
}
