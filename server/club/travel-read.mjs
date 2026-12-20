import {directlyConnectedDestinations} from '../../src/world/presentation/road-layer.mjs';
import {loadTravelConfiguration} from './travel-config.mjs';

export async function readTravelClub(db,accountId){
 const {rows:[club]}=await db.query('SELECT c.id,c.current_destination_id,c.treasury FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id WHERE m.account_id=$1 AND c.initialized_at IS NOT NULL',[accountId]);
 if(!club)throw Object.assign(Error('Club indisponible'),{status:403});
 if(!club.current_destination_id)throw Object.assign(Error('Position du club indisponible'),{status:409});
 return club;
}
export async function readAdjacentDestinations(db,originId){
 const ids=directlyConnectedDestinations(originId).filter(id=>id!==originId);
 if(!ids.length)return [];
 const {rows}=await db.query('SELECT id,american_name,name_key FROM public.destinations WHERE id=ANY($1::text[]) ORDER BY id',[ids]);
 return rows.map(d=>({id:d.id,name:d.american_name,nameKey:d.name_key}));
}
export function createTravelReadService(pool){
 return {async options(accountId){
  const club=await readTravelClub(pool,accountId);
  const destinations=await readAdjacentDestinations(pool,club.current_destination_id);
  const {rows:[pending]}=await pool.query("SELECT id FROM bb_game.club_travels WHERE club_id=$1 AND status='pending_choice'",[club.id]);
  let config=null;
  try{config=await loadTravelConfiguration(pool);}catch(error){if(![400,409].includes(error.status))throw error;}
  const reason=pending?'pending_choice':!config?'invalid_configuration':club.treasury<config.treasuryCost?'insufficient_treasury':null;
  return {currentDestinationId:club.current_destination_id,treasury:club.treasury,treasuryCost:config?.treasuryCost??null,fatigueCost:config?.fatigueCost??null,pendingTravelId:pending?.id??null,destinations:destinations.map(d=>({...d,available:reason===null,reason}))};
 }};
}
