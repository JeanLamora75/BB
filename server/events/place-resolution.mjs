import {initialState,validateState,applyEffects,simulateResolution,resumeResolution} from '../../src/data-studio/services/simulation.mjs';
const unsupported=()=>Object.assign(Error('Événement nécessitant une résolution non encore prise en charge'),{status:409});
// This adapter is intentionally limited to automatic, unconditional treasury effects.
// The caller must persist the returned delta atomically with the triggering action.
export async function resolvePlaceTreasuryEvent(db,{config,treasury,roster,now=Date.now(),allowChoice=false}){
 const {event,plans,effects,conditions,startEffects,endEffects}=config;
 if((!roster&&Number(event.cooldown_days)!==0)||(!roster&&event.presentation_mode==='immersive')||(roster?Object.values(conditions).some(c=>c.target!=='team'||c.metric!=='treasury'):event.condition_code||Object.keys(conditions).length))throw unsupported();
 if(!allowChoice&&Object.values(plans).some(plan=>plan.resolution.method==='choice'))throw unsupported();
 const supported=e=>e&&e.type==='stat_delta'&&(e.target==='team'&&e.metric==='treasury'||Array.isArray(roster)&&e.target==='all_characters'&&e.metric==='morale')&&e.modality==='instant'&&Number.isSafeInteger(e.value)&&e.reference_code===null;
 if(![...startEffects,...endEffects,...Object.values(effects)].every(supported))throw unsupported();
 if(!Number.isSafeInteger(treasury)||treasury<0)throw unsupported();
 const before=validateState({...initialState(),treasury,...(roster?{roster}:{})});
 const options={now,origin:'place'};
 const start=applyEffects(before,startEffects,options);
 let segment={after:start.after,trace:[],cascade:[]};
 if(event.resolution_code){
  const plan=plans[event.resolution_code];
  if(!plan)throw unsupported();
  segment=await simulateResolution(db,{...plan,state:start.after,origin:'place',context:{trigger:event.trigger_type}},{now,catalog:config});
  if(segment.status==='pending_choice'){
   if(!allowChoice)throw unsupported();
   return pending(config,treasury,segment,[...start.trace,...segment.trace],segment.cascade,now);
  }
 }
 const end=applyEffects(segment.after,endEffects,options);
 return {eventCode:event.event_code,treasuryDelta:end.after.treasury-treasury,...(roster?{roster:end.after.roster}:{}),trace:[...start.trace,...segment.trace,...end.trace],cascade:segment.cascade};
}

function pending(config,treasury,segment,trace,cascade,now){
 return {status:'pending_choice',eventCode:config.event.event_code,choices:segment.choices,resolution:{state:segment.after,continuation:segment.continuation,treasury,trace,cascade,now}};
}
// Only trusted persisted state may be supplied by the transaction boundary.
export async function resumePlaceEvent(db,{config,resolution,choiceCode}){
 const {state,continuation,treasury,trace,cascade,now}=resolution;
 const segment=await resumeResolution(db,{state,origin:'place',context:{trigger:config.event.trigger_type}},continuation,choiceCode,{now,catalog:config});
 const nextTrace=[...trace,...segment.trace],nextCascade=[...cascade,...segment.cascade];
 if(segment.status==='pending_choice')return pending(config,treasury,segment,nextTrace,nextCascade,now);
 const end=applyEffects(segment.after,config.endEffects,{now,origin:'place'});
 return {eventCode:config.event.event_code,treasuryDelta:end.after.treasury-treasury,roster:end.after.roster,trace:[...nextTrace,...end.trace],cascade:nextCascade};
}
