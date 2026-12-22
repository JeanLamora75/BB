import {loadTravelCandidate} from './travel-candidate.mjs';
let travelNetwork;
const getTravelNetwork=()=>travelNetwork??=loadTravelCandidate();
import {loadTravelConfiguration} from './travel-config.mjs';

import {assertTravelResources,readTravelChoices,travelState} from './travel-resolution.mjs';
import {checkResolutionAvailability} from '../../src/data-studio/services/simulation.mjs';
import {loadLocalization,translate} from '../../src/data-studio/services/localization.mjs';
import {transaction} from '../persistence/postgres.mjs';

export async function readTravelClub(db,accountId){
 const {rows:[club]}=await db.query('SELECT c.id,c.current_destination_id,c.treasury FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id WHERE m.account_id=$1 AND c.initialized_at IS NOT NULL',[accountId]);
 if(!club)throw Object.assign(Error('Club indisponible'),{status:403});
 if(!club.current_destination_id)throw Object.assign(Error('Position du club indisponible'),{status:409});
 return club;
}
export async function readAdjacentDestinations(db,originId){
 const ids=getTravelNetwork().adjacent(originId).filter(id=>id!==originId);
 if(!ids.length)return [];
 const {rows}=await db.query('SELECT id,american_name,name_key FROM public.destinations WHERE id=ANY($1::text[]) ORDER BY id',[ids]);
 return rows.map(d=>({id:d.id,name:d.american_name,nameKey:d.name_key,routeSegments:getTravelNetwork().route(originId,d.id).segments}));
}
export function travelPresentation(config,cascade=[]){
 if(config.presentationMode!=='immersive')return {};
 const event=config.event;
 const phase=key=>({titleKey:event[key+'_title_key'],descriptionKey:event[key+'_description_key'],illustrationCode:event[key+'_illustration_code']});
 return {presentation:{opening:phase('opening'),closing:phase('closing'),illustrationCatalog:config.illustrationCatalog,
  choiceLabels:Object.fromEntries(Object.values(config.plans).filter(plan=>plan.resolution.method==='choice').flatMap(plan=>plan.outcomes.map(row=>[row.code,row.name_key]))),
  steps:cascade.map(entry=>{
   const row=config.plans[entry.resolution_code]?.outcomes.find(x=>x.code===entry.outcome_code);
   return {titleKey:row?.name_key,descriptionKey:row?.description_key,illustrationCode:row?.illustration_code,narrativeMode:row?.narrative_mode,consequences:(entry.effects??[]).filter(e=>e.key==='treasury'&&Number.isFinite(e.before)&&Number.isFinite(e.after)&&e.before!==e.after).map(e=>{const delta=e.after-e.before;return {label:(delta>0?'+':'−')+Math.abs(delta).toLocaleString('fr-FR')+' PO',tone:delta>0?'beneficial':'adverse'};})};
  })}};
}
export function createTravelReadService(pool){
 return {async summary(accountId){
  const {rows:[row]}=await pool.query('SELECT bb_game.read_unacknowledged_travel($1::uuid) AS value',[accountId]);
  const travel=row?.value;
  if(!travel)return {travel:null};
  const narrative=travel.narrative_state;
  if(!narrative?.summary)throw Object.assign(Error('Bilan du voyage indisponible'),{status:409});
  return {travel:{...narrative.summary,...travelPresentation(travel.configuration_snapshot,narrative.summary.cascade),travelId:travel.id,status:'completed',version:travel.resolution_state.version,narrative}};
 },async acknowledge(accountId,travelId){
  if(typeof travelId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(travelId))
   throw Object.assign(Error('Identifiant de voyage invalide'),{status:400});
  const {rows:[row]}=await pool.query('SELECT bb_game.acknowledge_travel_summary($1::uuid,$2::uuid) AS value',[accountId,travelId]);
  if(!row?.value)throw Object.assign(Error('Bilan du voyage introuvable'),{status:404});
  return row.value;
 },async heartbeat(accountId,travelId){
  if(typeof travelId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(travelId))
   throw Object.assign(Error('Identifiant de voyage invalide'),{status:400});
  const {rows:[row]}=await pool.query('SELECT bb_game.refresh_travel_presence($1::uuid,$2::uuid) AS value',[accountId,travelId]);
  if(!row?.value)throw Object.assign(Error('Signal de présence indisponible'),{status:409});
  return {travelId,lastSeenAt:row.value.lastSeenAt,executionMode:row.value.executionMode};
 },async options(accountId){
  const club=await readTravelClub(pool,accountId);
  const destinations=await readAdjacentDestinations(pool,club.current_destination_id);
  let panoramas={};
  try {
   const {rows}=await pool.query('SELECT id,panorama_code FROM public.destinations WHERE id=ANY($1::text[])',[[club.current_destination_id,...destinations.map(d=>d.id)]]);
   panoramas=Object.fromEntries(rows.map(d=>[d.id,d.panorama_code]));
  } catch(error) {
   console.warn('[WorldMap] Lecture des panoramas indisponible :',error.code??'unknown');
  }
  let places=null;
  try {
   const result=await pool.query('SELECT id,name_key,place_type_code,icon_code FROM public.places WHERE destination_id=$1 ORDER BY id',[club.current_destination_id]);
   places=result.rows.map(p=>({id:p.id,nameKey:p.name_key,type:p.place_type_code,iconCode:p.icon_code}));
  } catch(error) {
   console.warn('[WorldMap] Lecture des lieux indisponible :',error.code??'unknown');
  }
  if(places?.length){
   try {
    const bundle=await loadLocalization();
    places=places.map(p=>{
     const label=translate(bundle,'fr',p.nameKey);
     return {...p,name:label.source?label.text:null};
    });
   } catch(error) {
    console.warn('[WorldMap] Traduction des lieux indisponible :',error.code??'unknown');
   }
  }
  const {rows:[row]}=await pool.query('SELECT bb_game.lock_pending_travel($1::uuid) AS value',[accountId]);
  const pending=row.value;
  const {rows:[capability]}=await pool.query("SELECT to_regprocedure('bb_game.read_unacknowledged_travel(uuid)') IS NOT NULL AS ready");
  const summary=capability.ready?(await pool.query('SELECT bb_game.read_unacknowledged_travel($1::uuid) AS value',[accountId])).rows[0]?.value:null;
  let config=null;
  try{config=await loadTravelConfiguration(pool,{allowImmersive:true});assertTravelResources(config);}catch(error){if(![400,404,409].includes(error.status))throw error;config=null;}
  let reason=pending?'pending_choice':summary?'unacknowledged_summary':!config?'invalid_configuration':club.treasury<config.treasuryCost?'insufficient_treasury':null;
  let reasonDetail=null;
  if(!reason&&destinations.length){
   try{
    const {rows:[r]}=await pool.query('SELECT bb_game.lock_travel_roster($1::uuid) AS value',[accountId]);
    const state=travelState({...club,treasury:club.treasury-config.treasuryCost},r.value);
    const check=await checkResolutionAvailability(pool,{...config.plans[config.event.resolution_code],state,context:{trigger:'travel'},origin:'travel'},{catalog:config});
    if(!check.available){reason='resolution_unavailable';reasonDetail=check.reason;}
   }catch(error){if(![400,404,409].includes(error.status))throw error;reason='invalid_configuration';}
  }
  return {...(config?travelPresentation(config):{}),currentDestinationId:club.current_destination_id,places,panoramas,treasury:club.treasury,treasuryCost:config?.treasuryCost??null,fatigueCost:config?.fatigueCost??null,pendingTravelId:pending?.id??null,unacknowledgedTravelId:summary?.id??null,destinations:destinations.map(d=>({...d,available:reason===null,reason,reasonDetail}))};
 },async pending(accountId){
  return transaction(pool,async client=>{
   await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
   const {rows:[c]}=await client.query('SELECT bb_game.lock_travel_club($1::uuid) AS value',[accountId]);
   const club=c.value;
   if(!club)throw Object.assign(Error('Club indisponible'),{status:403});
   const {rows:[r]}=await client.query('SELECT bb_game.lock_travel_roster($1::uuid) AS value',[accountId]);
   const {rows:[p]}=await client.query('SELECT bb_game.lock_pending_travel($1::uuid) AS value',[accountId]);
   const pending=p.value;
   if(!pending)return {travel:null};
   const config=pending.configuration_snapshot,state=pending.resolution_state;
   const narrative=config.presentationMode==='immersive'?state.narrative:null;
   if(config.presentationMode==='immersive'&&!narrative)throw Object.assign(Error('État narratif indisponible'),{status:409});
   const choices=!narrative||narrative.status==='CHOICE'?await readTravelChoices(client,{config,club,roster:r.value,state,now:Date.now()}):[];
   return {travel:{travelId:pending.id,status:pending.status,version:state.version,...(narrative?{narrative,...travelPresentation(config,state.cascade)}:{}),originDestinationId:pending.origin_destination_id,destinationId:pending.destination_id,currentDestinationId:club.current_destination_id,eventCode:pending.event_code,eventNameKey:config.event.name_key,treasury:club.treasury,roster:r.value,treasuryCost:config.treasuryCost,fatigueCost:config.fatigueCost,choices,cascade:state.cascade,trace:state.trace}};
  });
 }};
}
