import {buildMatchRosterSnapshot,prepareTrainingExpiration} from './match-effects.mjs';

// Repository methods must use the caller's transaction and the same club
// lock as training. The match repository owns durable match state and receipts.
export function createMatchEffectsLifecycle(repository){
 for(const name of ['lockClub','readLockedRoster','lockMatch','saveSnapshot','applyExpiration','markEffectsSettled']){
  if(typeof repository?.[name]!=='function')throw Error('Repository match incomplet : '+name);
 }
 async function lockedMatch(client,clubId,matchId){
  if(!await repository.lockClub(client,clubId))throw Error('Club introuvable');
  const match=await repository.lockMatch(client,clubId,matchId);
  if(!match||match.club_id!==clubId||match.id!==matchId)throw Error('Match introuvable');
  return match;
 }
 return {
  async capture(client,{clubId,matchId,now}){
   const match=await lockedMatch(client,clubId,matchId);
   if(match.snapshot)return match.snapshot;
   if(match.can_capture_effects!==true)throw Error('Verrouillage du match non autorisé');
   const roster=await repository.readLockedRoster(client,clubId);
   const snapshot=buildMatchRosterSnapshot(clubId,roster,now);
   await repository.saveSnapshot(client,clubId,matchId,snapshot);
   return snapshot;
  },
  async settle(client,{clubId,matchId}){
   const match=await lockedMatch(client,clubId,matchId);
   if(match.effects_settled===true)return {alreadySettled:true};
   if(match.definitively_validated!==true||match.training_admissible!==true||!match.snapshot)throw Error('Match non admissible au règlement');
   const roster=await repository.readLockedRoster(client,clubId);
   const changes=prepareTrainingExpiration(clubId,roster);
   await repository.applyExpiration(client,clubId,changes);
   await repository.markEffectsSettled(client,clubId,matchId);
   return {alreadySettled:false,playersChanged:changes.length};
  }
 };
}
