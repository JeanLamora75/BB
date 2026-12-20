import {pruneExpiredHourlyEffects} from './active-effects.mjs';
import {validateState} from '../../src/data-studio/services/simulation.mjs';

const attributes=['ma','st','ag','av','fatigue','morale'];
const incompatible=()=>Object.assign(Error('Configuration d’entraînement incompatible avec le moteur'),{status:409});
export function assertSupportedTrainingEffect(effect){
 if(effect.type==='stat_delta'){
  if(effect.target==='team'&&effect.metric==='treasury'&&effect.modality==='instant')return;
  if(effect.target==='character'&&[...attributes,'popularity'].includes(effect.metric))return;
 }else if(effect.target==='character'&&['medical_unavailability','injury_add','skill_add','skill_remove'].includes(effect.type))return;
 throw incompatible();
}

// Neutral placeholders are internal only; configuration must be checked before
// resolution so no condition or effect can read unsupported coach/inventory facts.
export function trainingState(player,club,now=Date.now()){
 player=pruneExpiredHourlyEffects(player,now);
 if(!Array.isArray(player.skills)||!Array.isArray(player.active_effects))throw incompatible();
 if(player.active_effects.some(e=>e.target!=='character'))throw incompatible();
 return validateState({
  ...Object.fromEntries(attributes.map(k=>[k,player[k]])),
  popularity:player.reputation,treasury:club.treasury,
  coach_popularity:0,inventory:{},
  injuries:player.injury_code==null?[]:[player.injury_code],
  skills:player.skills,active:player.active_effects
 });
}
export function trainingChanges(before,after){
 const added=after.injuries.filter((id,index)=>index>=before.injuries.length);
 if(before.injuries.some((id,index)=>after.injuries[index]!==id)||added.length>1)throw incompatible();
 const active=after.active.map(e=>({...e}));
 if(added.length){
  const medical=active.filter(e=>e.origin==='training'&&e.type==='medical_unavailability'&&e.modality==='hours'&&!e.injury_code);
  if(medical.length!==1)throw incompatible();
  medical[0].injury_code=added[0];
 }
 if(after.coach_popularity!==before.coach_popularity||JSON.stringify(after.inventory)!==JSON.stringify(before.inventory))throw incompatible();
 if(after.active.some(e=>e.target!=='character'))throw incompatible();
 return {player:{...Object.fromEntries(attributes.map(k=>[k,after[k]])),
  reputation:after.popularity,skills:after.skills,injury_code:before.injuries[0]??null,
  active_effects:active},club:{treasury:after.treasury}};
}
