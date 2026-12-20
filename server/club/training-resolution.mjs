import {previewEvent,trainingFatigueAllowed,trainingRefusalMessages} from '../../src/data-studio/services/events.mjs';
import {loadTrainingConfiguration} from './training-config.mjs';
import {trainingState,trainingChanges} from './training-state.mjs';

const conflict=message=>Object.assign(Error(message),{status:409});

// Internal operation, called only with locked rows and a trusted server context.
export async function resolveTraining({client,club,player,now,eventCode,matchLocked}){
 if(matchLocked!==false)throw conflict('Disponibilité du match non confirmée');
 const config=await loadTrainingConfiguration(client,eventCode);
 const state=trainingState(player,club,now);
 const {fatigueCost,injuryDurations,metric,treasuryCost,bonus,probabilities,...previewConfig}=config;
 assertTrainingFatigue(player.fatigue,fatigueCost);
 if(Number(club.treasury)<treasuryCost)throw conflict('Trésorerie insuffisante');

 const result=await previewEvent(client,{
  ...previewConfig,state,forceOccurrence:true,
  context:{trigger:'training',date:new Date(now).toISOString().slice(0,10),
   active:player.status==='active',available:true,status:player.status,
   in_match:false,tavern_accessible:false,lastOccurrence:null}
 },Math.random,{now});
 if(!result.occurred)throw conflict(trainingRefusalMessages[result.reason]??('Entraînement refusé : '+result.reason));
 const changes=trainingChanges(state,result.after);
 for(const effect of changes.player.active_effects){
  if(effect.origin!=='training'||effect.type!=='medical_unavailability'||!effect.injury_code)continue;
  const duration=injuryDurations[effect.injury_code];
  if(!Number.isSafeInteger(duration)||duration<=0)throw conflict('Durée médicale invalide');
  effect.expires_at=new Date(now+duration*3600000).toISOString();
  const simulated=result.after.active.find(e=>e.code===effect.code&&e.origin==='training'&&e.type==='medical_unavailability');
  if(simulated)Object.assign(simulated,{expires_at:effect.expires_at,injury_code:effect.injury_code});
 }
 return {changes,result};
}

export function assertTrainingFatigue(fatigue,cost){
 if(cost<=0||!trainingFatigueAllowed(fatigue,cost))throw conflict('Fatigue résultante incompatible avec l’entraînement');
}
