import {previewEvent} from '../../src/data-studio/services/events.mjs';
import {loadTrainingConfiguration} from './training-config.mjs';
import {trainingState,trainingChanges} from './training-state.mjs';

const conflict=message=>Object.assign(Error(message),{status:409});

// Internal operation, called only with locked rows and a trusted server context.
export async function resolveTraining({client,club,player,now,eventCode,matchLocked}){
 if(matchLocked!==false)throw conflict('Disponibilité du match non confirmée');
 const config=await loadTrainingConfiguration(client,eventCode);
 const state=trainingState(player,club,now);
 const {fatigueCost,...previewConfig}=config;
 assertTrainingFatigue(state.fatigue,fatigueCost);
 const result=await previewEvent(client,{
  ...previewConfig,state,forceOccurrence:true,
  context:{trigger:'training',date:new Date(now).toISOString().slice(0,10),
   active:player.status==='active',available:true,status:player.status,
   in_match:false,tavern_accessible:false,lastOccurrence:null}
 },Math.random,{now});
 if(!result.occurred)throw conflict('Entraînement refusé : '+result.reason);
 return {changes:trainingChanges(state,result.after),result};
}

export function assertTrainingFatigue(fatigue,cost){
 if(!Number.isSafeInteger(fatigue)||fatigue<0||fatigue>100||!Number.isSafeInteger(cost)||cost<=0||fatigue+cost>100)throw conflict('Fatigue résultante incompatible avec l’entraînement');
}
