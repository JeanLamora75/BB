import {initialState,validateState,applyEffects,simulateResolution} from '../../src/data-studio/services/simulation.mjs';
const unsupported=()=>Object.assign(Error('Événement nécessitant une résolution non encore prise en charge'),{status:409});
// This adapter is intentionally limited to automatic, unconditional treasury effects.
// The caller must persist the returned delta atomically with the triggering action.
export async function resolvePlaceTreasuryEvent(db,{config,treasury,roster,now=Date.now()}){
 const {event,plans,effects,conditions,startEffects,endEffects}=config;
 if(Number(event.cooldown_days)!==0||(!roster&&event.presentation_mode==='immersive')||(roster?Object.values(conditions).some(c=>c.target!=='team'||c.metric!=='treasury'):event.condition_code||Object.keys(conditions).length))throw unsupported();
 if(Object.values(plans).some(plan=>plan.resolution.method==='choice'))throw unsupported();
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
  if(segment.status==='pending_choice')throw unsupported();
 }
 const end=applyEffects(segment.after,endEffects,options);
 return {eventCode:event.event_code,treasuryDelta:end.after.treasury-treasury,...(roster?{roster:end.after.roster}:{}),trace:[...start.trace,...segment.trace,...end.trace],cascade:segment.cascade};
}
