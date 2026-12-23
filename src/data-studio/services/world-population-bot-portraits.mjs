import {productionClubPortraits} from '../../../server/club/portraits.mjs';

// Called only by the explicit validation phase, never by simulation or preview.
export async function finalizeBotPortraits(db,club,{portraits=productionClubPortraits}={}){
 if(club.excluded||club.managerId!==null||!Array.isArray(club.players)||!club.players.length||club.players.some(p=>p.race_id!==club.race)||new Set(club.players.map(p=>p.id)).size!==club.players.length)throw Error('Effectif BOT invalide');
 const players=structuredClone(club.players),proofs={};
 const graphic=await portraits.open(db,{race_id:club.race,draft:{referenceRevision:club.referenceRevision,players}});
 try{
  for(const player of players){
   if(!player.portrait_config)player.portrait_config=await graphic.generate(player);
   const proof=await graphic.finalize(player);
   if(!await graphic.verify(player,proof))throw Error('Portrait BOT non conforme');
   proofs[player.id]=proof;
  }
  await graphic.checkReferences();
  return {...club,players,proofs,portraitStatus:'verified'};
 }finally{await graphic.close();}
}
