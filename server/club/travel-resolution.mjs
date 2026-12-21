import {initialState,validateState,applyEffects,simulateResolution,resumeResolution,availableChoices} from '../../src/data-studio/services/simulation.mjs';

const invalid=()=>Object.assign(Error('Configuration de voyage non prise en charge'),{status:409});
// Only resources with authoritative persistence are supported; never simulate
// individual character or coach consequences against invented game values.
export function assertTravelResources(config){
 for(const e of [...config.startEffects,...config.endEffects,...Object.values(config.effects)]){
  if(e.type!=='stat_delta'||e.modality!=='instant'||!Number.isSafeInteger(e.value)||
   !(e.target==='team'&&e.metric==='treasury'||e.target==='all_characters'&&e.metric==='fatigue'))throw invalid();
 }
 for(const c of Object.values(config.conditions)){
  if(c.target!=='team'||c.metric!=='treasury')throw invalid();
 }
}
export function travelState(club,roster){
 return validateState({...initialState(),treasury:club.treasury,roster:roster.map(p=>({id:p.id,fatigue:p.fatigue}))});
}
const context={trigger:'travel'};
const deferredEffect=e=>e?.target==='all_characters'&&e.metric==='fatigue'&&e.value<0;
function travelCatalog(config){
 return config.presentationMode==='immersive'?{...config,plans:Object.fromEntries(Object.entries(config.plans).map(([id,plan])=>[id,{...plan,outcomes:plan.outcomes.map(row=>({...row,effects:(row.effects??[]).filter(code=>!deferredEffect(config.effects[code]))}))}]))}:config;
}

export async function resolveTravelSegment(db,{config,club,roster,previous=null,choiceCode=null,now,holdFinalization=false}){
 assertTravelResources(config);
 const before=travelState(club,roster);
 const immersive=config.presentationMode==='immersive';
 const catalog=travelCatalog(config);
 const options={now,catalog};
 const input={state:before,context,origin:'travel'};
 const segment=previous
  ?await resumeResolution(db,input,previous.continuation,choiceCode,options)
  :await simulateResolution(db,{...input,...catalog.plans[config.event.resolution_code]},options);
 const pending=segment.status==='pending_choice';
 const deferred=immersive?[...(previous?.deferredEffects??[]),...segment.cascade.flatMap(entry=>{
  const outcome=config.plans[entry.resolution_code].outcomes.find(row=>row.code===entry.outcome_code);
  return (outcome.effects??[]).filter(code=>deferredEffect(config.effects[code]));
 })]:[];
 const awaitingFinalization=immersive&&holdFinalization&&!pending;
 const end=pending||awaitingFinalization?{after:segment.after,trace:[]}:applyEffects(segment.after,[...config.endEffects,...deferred.map(code=>config.effects[code])],{now,origin:'travel'});
 const after=end.after;
 const state={version:(previous?.version??0)+1,continuation:pending?segment.continuation:null,
  cascade:[...(previous?.cascade??[]),...segment.cascade],trace:[...(previous?.trace??[]),...segment.trace,...end.trace]};
 if(immersive)state.deferredEffects=pending||awaitingFinalization?deferred:[];
 if(awaitingFinalization)state.awaitingFinalization=true;
 return {state,choices:pending?segment.choices:[],pending:pending||awaitingFinalization,treasuryDelta:after.treasury-before.treasury,
  rosterFatigue:Object.fromEntries(after.roster.map(p=>[p.id,p.fatigue])),after:{treasury:after.treasury,roster:after.roster}};
}
export async function readTravelChoices(db,{config,club,roster,state,now}){
 assertTravelResources(config);
 const c=state.continuation;
 if(!c||!Object.hasOwn(config.plans,c.resolution_code))throw invalid();
 const catalog=travelCatalog(config);
 return availableChoices(db,{...catalog.plans[c.resolution_code],state:travelState(club,roster),context,origin:'travel'},
  {now,catalog,visited:c.visited,count:c.effect_count});
}

export function finalizeTravelSegment({config,club,roster,previous,now}){
 assertTravelResources(config);
 if(config.presentationMode!=='immersive'||previous?.awaitingFinalization!==true||previous.continuation!==null)throw invalid();
 const before=travelState(club,roster);
 const deferred=(previous.deferredEffects??[]).map(code=>config.effects[code]);
 if(!deferred.every(deferredEffect))throw invalid();
 const end=applyEffects(before,[...config.endEffects,...deferred],{now,origin:'travel'});
 const after=end.after;
 const state={...previous,version:previous.version+1,awaitingFinalization:false,deferredEffects:[],trace:[...previous.trace,...end.trace]};
 return {state,choices:[],pending:false,treasuryDelta:after.treasury-before.treasury,
  rosterFatigue:Object.fromEntries(after.roster.map(p=>[p.id,p.fatigue])),after:{treasury:after.treasury,roster:after.roster}};
}
