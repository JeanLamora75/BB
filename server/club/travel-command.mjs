import {randomUUID} from 'node:crypto';
import {createNarrativeState,advanceNarrativeState,NarrativeStatus} from '../events/narrative-state.mjs';
import {createTravelTransaction} from './travel-transaction.mjs';
import {loadTravelConfiguration} from './travel-config.mjs';
import {readAdjacentDestinations} from './travel-read.mjs';
import {assertTravelResources,resolveTravelSegment,travelState} from './travel-resolution.mjs';

import {applyEffects} from '../../src/data-studio/services/simulation.mjs';

const fail=(message,status=409)=>Object.assign(Error(message),{status});
export const postgresTravelLocks=Object.freeze({
 async lockClub(client,accountId){
  const {rows:[row]}=await client.query('SELECT bb_game.lock_travel_club($1::uuid) AS value',[accountId]);return row.value;
 },
 async lockRoster(client,accountId){
  const {rows:[row]}=await client.query('SELECT bb_game.lock_travel_roster($1::uuid) AS value',[accountId]);return row.value;
 },
 async lockPending(client,accountId){
  const {rows:[row]}=await client.query('SELECT bb_game.lock_pending_travel($1::uuid) AS value',[accountId]);return row.value;
 }
});
export function createTravelCommand(pool){
 const run=createTravelTransaction(pool,postgresTravelLocks);
 return async function execute(command){
  return run(command,async ({client,club,roster,pending,now})=>{
   let config,travelId,destinationId,previous=null,resources=club,narrative=null;
   if(command.operation==='start'){
    if(!club.current_destination_id)throw fail('Position du club indisponible');
    const destinations=await readAdjacentDestinations(client,club.current_destination_id);
    if(!destinations.some(d=>d.id===command.destinationId))throw fail('Destination non accessible');
    config=await loadTravelConfiguration(client);
    assertTravelResources(config);
    if(club.treasury<config.treasuryCost)throw fail('Trésorerie insuffisante');
    travelId=randomUUID();destinationId=command.destinationId;
    resources={...club,treasury:club.treasury-config.treasuryCost};
    if(config.presentationMode==='immersive')narrative=createNarrativeState({now});
    await client.query('SELECT bb_game.start_club_travel($1::uuid,$2::uuid,$3,$4::jsonb,$5::jsonb)',
     [command.accountId,travelId,destinationId,JSON.stringify(config),JSON.stringify({version:0,continuation:null,cascade:[],trace:[],...(narrative?{narrative}:{})})]);
   }else{
    config=pending.configuration_snapshot;travelId=pending.id;destinationId=pending.destination_id;
    previous=pending.resolution_state;
    if(config.presentationMode==='immersive'){
     narrative=previous.narrative;
     if(!narrative||narrative.status!==NarrativeStatus.CHOICE)throw fail('Étape narrative incompatible avec un choix');
     narrative=advanceNarrativeState(narrative,NarrativeStatus.RESOLVING,{expectedVersion:narrative.version,now});
    }
    if(pending.origin_destination_id!==club.current_destination_id)throw fail('Position du club modifiée');
   }
   const segment=await resolveTravelSegment(client,{config,club:resources,roster,previous,choiceCode:command.choiceCode??null,now});
   if(command.operation==='start'){
    const start=applyEffects(travelState(club,roster),config.startEffects,{now,origin:'travel'});
    segment.state.trace=[...start.trace,...segment.state.trace];
   }
   const result={travelId,status:segment.pending?'pending_choice':'completed',version:segment.state.version,
    originDestinationId:club.current_destination_id,destinationId,currentDestinationId:segment.pending?club.current_destination_id:destinationId,
    eventCode:config.event.code,eventNameKey:config.event.name_key,treasury:segment.after.treasury,roster:segment.after.roster,
    treasuryCost:config.treasuryCost,fatigueCost:config.fatigueCost,choices:segment.choices,
    cascade:segment.state.cascade,trace:segment.state.trace};
   if(narrative){
    const advance=status=>{narrative=advanceNarrativeState(narrative,status,{expectedVersion:narrative.version,now});};
    if(segment.pending)advance(NarrativeStatus.CHOICE);
    else {advance(NarrativeStatus.FINALIZING);advance(NarrativeStatus.COMPLETED);narrative={...narrative,summary:result};}
    segment.state.narrative=narrative;
   }
   await client.query('SELECT bb_game.settle_club_travel($1::uuid,$2::uuid,$3::integer,$4::jsonb,$5::integer,$6::jsonb,$7::jsonb)',
    [command.accountId,travelId,previous?.version??0,JSON.stringify(segment.state),segment.treasuryDelta,JSON.stringify(segment.rosterFatigue),segment.pending?null:JSON.stringify(result)]);
   return result;
  });
 };
}
