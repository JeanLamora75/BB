import {effectivePlayer,expireTrainingBonuses} from './active-effects.mjs';

function assertRoster(clubId,players){
 if(typeof clubId!=='string'||!Array.isArray(players)||players.some(p=>!p||typeof p.id!=='string'||p.club_id!==clubId)||new Set(players.map(p=>p.id)).size!==players.length)throw Error('Effectif du club invalide');
}

// Caller supplies the authoritative roster under the club lock.
// The match service must persist this snapshot at its composition lock point.
export function buildMatchRosterSnapshot(clubId,players,now){
 assertRoster(clubId,players);
 if(!Number.isFinite(now))throw Error('Horloge serveur invalide');
 return {club_id:clubId,captured_at:new Date(now).toISOString(),
  players:players.map(player=>{
   const p=effectivePlayer(player,now);
   return {id:p.id,status:p.status,characteristics:p.effective,
    skills:p.effective_skills,medically_unavailable:p.medically_unavailable};
  })};
}

// Pure transformation only. Caller must establish admissibility, definitive
// validation, exactly-once settlement and a complete locked club roster.
export function prepareTrainingExpiration(clubId,players){
 assertRoster(clubId,players);
 return players.flatMap(player=>{
  const next=expireTrainingBonuses(player);
  return next.active_effects.length===(player.active_effects??[]).length?[]:
   [{player_id:player.id,active_effects:next.active_effects}];
 });
}
