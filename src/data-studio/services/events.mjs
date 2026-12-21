import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {validateRecord} from './references.mjs';
import {getResolution} from './resolutions.mjs';
import {resumeResolution,simulateResolution,validateState,snapshot,isTrainingBonus,applyEffects,readEffects,isDeferredTravelRecovery} from './simulation.mjs';
const bad=message=>Object.assign(Error(message),{status:400});
const triggerTypes=['daily','consume','equip','match_validated','training','travel'];
const booleanKeys=['active','tavern_accessible','in_match','available'];
function day(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))throw bad('Date invalide');const t=Date.parse(s+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==s)throw bad('Date invalide');return t/86400000;}
export function hasActiveTrainingBonus(state){return state.active.some(isTrainingBonus);}
export function evaluateCondition(condition,context,state){
 if(!condition)return true;
 const facts=condition.target==='coach'?{popularity:state.effective.coach_popularity}:condition.target==='team'?{treasury:state.effective.treasury,inventory:Object.keys(state.inventory).filter(k=>state.inventory[k]>0),...context.teamFacts}:{...state.effective,skills:state.effective_skills,injuries:state.injuries,...Object.fromEntries(booleanKeys.map(k=>[k,context[k]])),eligible:context.active&&context.tavern_accessible&&!context.in_match&&context.available,status:context.status,...context.characterFacts,has_active_training_bonus:hasActiveTrainingBonus(state)};
 if(condition.archived)throw bad('Condition archivée');

 if(!Object.hasOwn(facts,condition.metric))throw bad('Métrique non prise en charge : '+condition.metric);
 const a=facts[condition.metric],b=condition.value;
 if(condition.operator==='contains'||condition.operator==='not_contains'){if(!Array.isArray(a)||typeof b!=='string')throw bad('Collection invalide');return a.includes(b)===(condition.operator==='contains');}
 if(a===undefined||typeof a!==typeof b)throw bad('Type de condition incompatible');
 if(condition.operator==='eq')return a===b;
 if(condition.operator==='ne')return a!==b;
 if(typeof a!=='number')throw bad('Comparaison ordonnée réservée aux nombres');
 switch(condition.operator){case 'lt':return a<b;case 'lte':return a<=b;case 'gt':return a>b;case 'gte':return a>=b;default:throw bad('Opérateur inconnu');}
}
export function trainingFatigueAllowed(fatigue,cost){return Number.isSafeInteger(fatigue)&&fatigue>=0&&fatigue<=100&&Number.isSafeInteger(cost)&&cost>=0&&fatigue+cost<=100;}
export const trainingRefusalMessages={insufficient_treasury:'Trésorerie insuffisante',fatigue_limit:'Limite de fatigue dépassée (100 maximum)'};
// Preview-only catalog: capture reachable plans and their referenced effects and conditions.
async function capturePreviewCatalog(db,root){
 const plans=Object.create(null),conditions=Object.create(null),effectCodes=new Set(),visiting=new Set();
 async function visit(plan){
  const id=plan.resolution.code;
  if(visiting.has(id))throw bad('Cycle de résolutions');
  if(Object.hasOwn(plans,id))return;
  if(Object.keys(plans).length>=200)throw bad('Catalogue de simulation trop volumineux');
  visiting.add(id);plans[id]=plan;
  for(const row of plan.outcomes){
   for(const code of row.effects??[])effectCodes.add(code);
   const condition=row.availability_condition_code;
   if(condition&&!Object.hasOwn(conditions,condition)){
    const found=await db.query('SELECT target,metric,operator,value,archived FROM public.conditions WHERE code=$1',[condition]);
    if(!found.rows.length)throw bad('Condition de choix inconnue');
    conditions[condition]=found.rows[0];
   }
   if(row.next_resolution_code)await visit(await getResolution(db,row.next_resolution_code));
  }
  visiting.delete(id);
 }
 await visit(root);
 return {plans,conditions,effects:Object.fromEntries(await readEffects(db,[...effectCodes]))};
}
// Continuations are preview-only and valid for this server process.
const previewSigningKey=randomBytes(32);
function signPreviewContinuation(value){
 const {integrity,...payload}=value;
 return {...payload,integrity:createHmac('sha256',previewSigningKey).update(JSON.stringify(payload)).digest('hex')};
}
function wrapContinuation(value){return value.presentationMode==='immersive'?signPreviewContinuation(value):value;}
function verifyPreviewContinuation(value){
 if(typeof value.integrity!=='string'||! /^[a-f0-9]{64}$/.test(value.integrity))throw bad('Continuation immersive non authentifiée');
 const expected=signPreviewContinuation(value).integrity;
 if(!timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(value.integrity,'hex')))throw bad('Continuation immersive modifiée ou expirée');
}
export async function previewEvent(db,input,random=Math.random,{now=Date.now()}={}){
 const event=validateRecord('events',input?.event),context=input?.context;
 const presentationMode=input?.presentationMode??'legacy';
 if(!['legacy','immersive'].includes(presentationMode))throw bad('Mode de présentation invalide');
 const state=snapshot(validateState(input?.state),now);
 if(!context||!triggerTypes.includes(context.trigger)||!booleanKeys.every(k=>typeof context[k]==='boolean')||typeof input.forceOccurrence!=='boolean')throw bad('Contexte fictif invalide');
 if(context.trigger==='travel'&&!Array.isArray(state.roster))throw bad('Effectif fictif requis pour le voyage');
 const today=day(context.date),last=context.lastOccurrence==null?null:day(context.lastOccurrence);
 if(last!==null&&last>today)throw bad('Dernière occurrence future');
 const t=await db.query('SELECT code,type FROM public.triggers WHERE code=$1',[event.trigger_code]);
 if(!t.rows.length)throw bad('Déclencheur inconnu');
 let condition=null;
 if(event.condition_code!==null){const c=await db.query('SELECT target,metric,operator,value,archived FROM public.conditions WHERE code=$1',[event.condition_code]);if(!c.rows.length)throw bad('Condition inconnue');condition=c.rows[0];}
 const resolution=await getResolution(db,event.resolution_code);
 const trainingBlocked=context.trigger==='training'&&hasActiveTrainingBonus(state);
 const medicalBlocked=context.trigger==='training'&&state.medically_unavailable;
 const eligible=!trainingBlocked&&!medicalBlocked&&evaluateCondition(condition,{...context,available:context.available&&!state.medically_unavailable},state);
 const triggerMatches=t.rows[0].type===context.trigger;
 const cooldownReady=last===null||(today-last>=event.cooldown_days&&!(context.trigger==='daily'&&today===last));
 const result={eligible,triggerMatches,cooldownReady,occurred:false,reason:null,before:state,after:state,trace:[],notification:null};
 if(!triggerMatches||!eligible||!cooldownReady){result.reason=!triggerMatches?'trigger':!eligible?(trainingBlocked?'active_training_bonus':medicalBlocked?'medical_unavailability':'condition'):'cooldown';return result;}
 const pending=input.systematic_effects;
 if(pending!==undefined&&(!Array.isArray(pending)||pending.length>200||pending.some(x=>!x||!['start','end'].includes(x.phase)||typeof x.effect_code!=='string')||new Set(pending.map(x=>x.phase+':'+x.effect_code)).size!==pending.length))throw bad('Associations systématiques invalides');
 const links=pending===undefined?await db.query('SELECT effect_code,phase FROM public.event_effects WHERE event_code=$1 ORDER BY phase,sort_order',[event.code]):{rows:pending};
 const effects=await readEffects(db,[...new Set(links.rows.map(x=>x.effect_code))]);
 for(const link of links.rows){const effect=effects.get(link.effect_code);if(!['start','end'].includes(link.phase)||effect.modality!=='instant')throw bad('Effet systématique incompatible : '+link.effect_code);if(link.phase==='start'&&effect.type==='stat_delta'&&effect.metric==='treasury'&&effect.target!=='team')throw bad('Coût incompatible');}
 const phaseEffects=phase=>links.rows.filter(x=>x.phase===phase).map(x=>effects.get(x.effect_code));
 if(context.trigger==='travel'){
  const start=phaseEffects('start'),end=phaseEffects('end');
  if(event.probability!==1||event.cooldown_days!==0||event.condition_code!==null||start.length!==1||end.length!==1||!start.every(e=>e.type==='stat_delta'&&e.target==='team'&&e.metric==='treasury'&&Number.isSafeInteger(e.value)&&e.value<=0)||!end.every(e=>e.type==='stat_delta'&&e.target==='all_characters'&&e.metric==='fatigue'&&Number.isSafeInteger(e.value)&&e.value>=0))throw bad('Configuration de voyage invalide');
  if(state.treasury < -start[0].value){result.reason='insufficient_treasury';return result;}
 }
 if(context.trigger==='training'){
  const cost=phaseEffects('start').filter(e=>e.type==='stat_delta'&&e.target==='team'&&e.metric==='treasury'&&e.value<0).reduce((sum,e)=>sum-e.value,0);
  const fatigueCost=phaseEffects('end').filter(e=>e.type==='stat_delta'&&e.target==='character'&&e.metric==='fatigue'&&e.value>0).reduce((sum,e)=>sum+e.value,0);
  if(state.treasury<cost){result.reason='insufficient_treasury';return result;}
  if(!trainingFatigueAllowed(state.fatigue,fatigueCost)){result.reason='fatigue_limit';return result;}
 }
 if(!input.forceOccurrence&&random()>=event.probability){result.reason='probability';return result;}
 const deferTravelRecovery=presentationMode==='immersive'&&context.trigger==='travel';
 const catalog=presentationMode==='immersive'?await capturePreviewCatalog(db,resolution):null;
 const start=applyEffects(state,phaseEffects('start'),{now});
 const simulation=await simulateResolution(db,{...resolution,state:start.after,origin:context.trigger==='training'?'training':null,forcedCode:input.forcedCode??null,conditionResults:input.conditionResults??{},context,presentationMode,deferTravelRecovery},{now,catalog});
 if(simulation.status==='pending_choice')return {...result,...simulation,before:state,trace:[...start.trace.map(x=>({...x,phase:'start'})),...simulation.trace],occurred:true,reason:'pending_choice',lastOccurrence:context.date,eventContinuation:wrapContinuation({resolution:simulation.continuation,endEffects:phaseEffects('end'),context,origin:context.trigger==='training'?'training':null,message_key:event.name_key,...(presentationMode==='immersive'?{presentationMode,catalog,deferredEffects:simulation.deferredEffects??[]}:{})})};
 const end=applyEffects(simulation.after,[...phaseEffects('end'),...(simulation.deferredEffects??[])],{now});
 return {...result,...simulation,before:state,after:end.after,trace:[...start.trace.map(x=>({...x,phase:'start'})),...simulation.trace,...end.trace.map(x=>({...x,phase:'end'}))],occurred:true,reason:'occurred',notification:{message_key:event.name_key,read:false},lastOccurrence:context.date};
}

 // Preview continuation only; production callers must persist and authenticate this state.
export async function resumeEventPreview(db,input,{now=Date.now()}={}){
 const pending=input?.eventContinuation;
 if(!pending||!pending.resolution||!Array.isArray(pending.endEffects)||pending.endEffects.length>200||typeof pending.message_key!=='string'||!pending.context||!triggerTypes.includes(pending.context.trigger))throw bad('Continuation événementielle invalide');
 const presentationMode=pending.presentationMode??'legacy';
 if(!['legacy','immersive'].includes(presentationMode))throw bad('Mode de présentation invalide');
 const deferTravelRecovery=presentationMode==='immersive'&&pending.context.trigger==='travel';
 const previousDeferred=pending.deferredEffects??[];
 if(!Array.isArray(previousDeferred)||previousDeferred.length>10000||!previousDeferred.every(e=>isDeferredTravelRecovery(e)&&Number.isSafeInteger(e.value))||(!deferTravelRecovery&&previousDeferred.length))throw bad('Récupérations différées invalides');
 const state=snapshot(validateState(input.state),now);
 if(presentationMode==='immersive')verifyPreviewContinuation(pending);
 else if(pending.integrity!==undefined||pending.catalog!==undefined||pending.executionMode!==undefined)throw bad('Mode de continuation incompatible');
 const catalog=presentationMode==='immersive'?pending.catalog:null;
 if(presentationMode==='immersive'&&(!catalog?.plans||!catalog.effects||!catalog.conditions||!Object.hasOwn(catalog.plans,pending.resolution.resolution_code)))throw bad('Catalogue fictif figé invalide');
 const automatic=pending.executionMode==='automatic'||input.automatic===true;
 if(automatic&&presentationMode!=='immersive')throw bad('Résolution automatique réservée à la simulation immersive');
 let choiceCode=input.choiceCode;
 if(automatic){
  const plan=catalog.plans[pending.resolution.resolution_code];
  const fallback=plan.outcomes.find(row=>row.code===plan.resolution.automatic_choice_code&&!row.availability_condition_code);
  if(!fallback)throw bad('Choix automatique inconditionnel manquant');
  choiceCode=fallback.code;
 }
 const automaticChoices=automatic?[...(pending.automaticChoices??[]),choiceCode]:[];
 const simulation=await resumeResolution(db,{state,context:pending.context,origin:pending.origin??null,conditionResults:input.conditionResults??{},presentationMode,deferTravelRecovery},pending.resolution,choiceCode,{now,catalog});
 const deferredEffects=[...previousDeferred,...(simulation.deferredEffects??[])];
 const result={...simulation,occurred:true,lastOccurrence:pending.context.date,notification:null,...(automatic?{executionMode:'automatic',automaticChoices}:{})};
 if(simulation.status==='pending_choice')return {...result,reason:'pending_choice',eventContinuation:wrapContinuation({...pending,resolution:simulation.continuation,...(automatic?{executionMode:'automatic',automaticChoices}:{}),...(deferTravelRecovery?{deferredEffects}:{})})};
 const end=applyEffects(simulation.after,[...pending.endEffects,...deferredEffects],{now});
 return {...result,status:'completed',reason:'occurred',after:end.after,trace:[...simulation.trace,...end.trace.map(x=>({...x,phase:'end'}))],notification:{message_key:pending.message_key,read:false}};
}
