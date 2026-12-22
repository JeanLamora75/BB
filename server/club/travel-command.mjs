import {randomUUID} from 'node:crypto';
import {createNarrativeState,advanceNarrativeState,NarrativeStatus,ExecutionMode,narrativeTimedOut} from '../events/narrative-state.mjs';
import {createTravelTransaction} from './travel-transaction.mjs';
import {loadTravelConfiguration} from './travel-config.mjs';
import {readAdjacentDestinations,travelPresentation} from './travel-read.mjs';
import {assertTravelResources,resolveTravelSegment,travelState,readTravelChoices,finalizeTravelSegment} from './travel-resolution.mjs';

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
 async function execute(command,automatic=false){
  if(automatic&&!['advance','resolve'].includes(command.operation))throw fail('Commande automatique invalide');
  return run(command,async ({client,club,roster,pending,now})=>{
   let config,travelId,destinationId,previous=null,resources=club,narrative=null,finalizing=false;
   if(command.operation==='start'){
    if(!club.current_destination_id)throw fail('Position du club indisponible');
    const destinations=await readAdjacentDestinations(client,club.current_destination_id);
    if(!destinations.some(d=>d.id===command.destinationId))throw fail('Destination non accessible');
    config=await loadTravelConfiguration(client,{allowImmersive:true});
    assertTravelResources(config);
    if(club.treasury<config.treasuryCost)throw fail('Trésorerie insuffisante');
    travelId=randomUUID();destinationId=command.destinationId;
    resources={...club,treasury:club.treasury-config.treasuryCost};
    if(config.presentationMode==='immersive')narrative=createNarrativeState({opening:true,now});
    const initial={version:0,continuation:null,cascade:[],trace:[]};
    if(narrative){
     initial.narrative=narrative;
     initial.trace=applyEffects(travelState(club,roster),config.startEffects,{now,origin:'travel'}).trace;
     narrative={...narrative,effects:{applied:initial.trace,deferred:[]}};
     initial.narrative=narrative;
    }
    try{await client.query('SELECT bb_game.start_club_travel($1::uuid,$2::uuid,$3,$4::jsonb,$5::jsonb)',
     [command.accountId,travelId,destinationId,JSON.stringify(config),JSON.stringify(initial)]);}
    catch(error){if(error.code==='23514'&&/unacknowledged/i.test(error.message))throw fail('Consultez le bilan du voyage précédent');throw error;}
    if(narrative)return {travelId,status:'pending_choice',version:0,narrative,...travelPresentation(config),originDestinationId:club.current_destination_id,destinationId,currentDestinationId:club.current_destination_id,treasury:resources.treasury,choices:[]};
   }else{
    config=pending.configuration_snapshot;travelId=pending.id;destinationId=pending.destination_id;
    previous=pending.resolution_state;
    if(config.presentationMode==='immersive'){
     narrative=previous.narrative;
     if(!narrative||(automatic?narrative.executionMode!==ExecutionMode.AUTOMATIC:narrative.executionMode!==ExecutionMode.MANUAL||narrativeTimedOut(narrative,now)))
      throw fail('Voyage réservé à la résolution automatique');
     if(automatic&&command.operation==='resolve'){
      const fallback=config.automaticChoices?.[previous.continuation?.resolution_code];
      if(typeof fallback!=='string'||command.choiceCode!==fallback)
       throw fail('Choix automatique incompatible avec la configuration du voyage');
     }
     if(command.operation==='advance'&&narrative?.status===NarrativeStatus.NARRATIVE&&previous.awaitingFinalization!==true){
      if(pending.origin_destination_id!==club.current_destination_id||!previous.continuation)throw fail('Progression narrative invalide');
      const next=advanceNarrativeState(narrative,NarrativeStatus.CHOICE,{expectedVersion:narrative.version,now});
      const state={...previous,version:previous.version+1,narrative:next};
      const choices=await readTravelChoices(client,{config,club,roster,state,now});
      const result={travelId,status:'pending_choice',version:state.version,narrative:next,...travelPresentation(config,state.cascade),
       originDestinationId:club.current_destination_id,destinationId,currentDestinationId:club.current_destination_id,
       eventCode:config.event.code,eventNameKey:config.event.name_key,treasury:club.treasury,roster:travelState(club,roster).roster,
       treasuryCost:config.treasuryCost,fatigueCost:config.fatigueCost,choices,cascade:state.cascade,trace:state.trace};
      await client.query('SELECT bb_game.settle_club_travel($1::uuid,$2::uuid,$3::integer,$4::jsonb,$5::integer,$6::jsonb,$7::jsonb)',
       [command.accountId,travelId,previous.version,JSON.stringify(state),0,'{}',null]);
      return result;
     }
     finalizing=command.operation==='advance'&&narrative?.status===NarrativeStatus.NARRATIVE&&previous.awaitingFinalization===true;
     const expected=command.operation==='advance'?(finalizing?NarrativeStatus.NARRATIVE:NarrativeStatus.OPENING):NarrativeStatus.CHOICE;
     if(!narrative||narrative.status!==expected)throw fail('Étape narrative incompatible avec la commande');
     narrative=advanceNarrativeState(narrative,finalizing?NarrativeStatus.FINALIZING:NarrativeStatus.RESOLVING,{expectedVersion:narrative.version,now});
    }
    if((automatic||command.operation==='advance')&&config.presentationMode!=='immersive')throw fail('Progression narrative indisponible');
    if(pending.origin_destination_id!==club.current_destination_id)throw fail('Position du club modifiée');
   }
   let segment=finalizing?finalizeTravelSegment({config,club:resources,roster,previous,now}):await resolveTravelSegment(client,{config,club:resources,roster,previous:command.operation==='advance'?null:previous,choiceCode:command.choiceCode??null,now,holdFinalization:!!narrative});
   if(command.operation==='start'){
    const start=applyEffects(travelState(club,roster),config.startEffects,{now,origin:'travel'});
    segment.state.trace=[...start.trace,...segment.state.trace];
   }
   if(command.operation==='advance'&&!finalizing){
    segment.state.version=previous.version+1;
    segment.state.trace=[...previous.trace,...segment.state.trace];
   }
   // A silent terminal segment needs no acknowledgement before settlement.
   if(narrative&&segment.state.awaitingFinalization===true){
    const fresh=segment.state.cascade.slice(previous?.cascade?.length??0);
    const silent=fresh.length>0&&fresh.every(entry=>config.plans[entry.resolution_code]?.outcomes.find(row=>row.code===entry.outcome_code)?.narrative_mode==='silent');
    if(silent){
     const intermediate={...resources,treasury:segment.after.treasury};
     const end=finalizeTravelSegment({config,club:intermediate,roster:segment.after.roster,previous:segment.state,now});
     segment={...end,state:{...end.state,version:segment.state.version},treasuryDelta:segment.treasuryDelta+end.treasuryDelta};
    }
   }
   const result={travelId,status:segment.pending?'pending_choice':'completed',version:segment.state.version,
    originDestinationId:club.current_destination_id,destinationId,currentDestinationId:segment.pending?club.current_destination_id:destinationId,
    eventCode:config.event.code,eventNameKey:config.event.name_key,treasury:segment.after.treasury,roster:segment.after.roster,
    treasuryCost:config.treasuryCost,fatigueCost:config.fatigueCost,choices:segment.choices,
    cascade:segment.state.cascade,trace:segment.state.trace};
   if(narrative){
    Object.assign(result,travelPresentation(config,segment.state.cascade));
    const advance=status=>{narrative=advanceNarrativeState(narrative,status,{expectedVersion:narrative.version,now});};
    if(segment.pending){
     advance(segment.state.awaitingFinalization?NarrativeStatus.NARRATIVE:NarrativeStatus.CHOICE);
     if(narrative.status===NarrativeStatus.NARRATIVE)result.choices=[];
    }
    else {if(!finalizing)advance(NarrativeStatus.FINALIZING);advance(NarrativeStatus.COMPLETED);narrative={...narrative,summary:{...result}};}
    // Project the authoritative resolution history; never draw or apply effects here.
    narrative={...narrative,
     decisions:[...(narrative.decisions??[]),...(command.operation==='resolve'?[{choiceCode:command.choiceCode,version:previous.version}]:[])],
     rolls:segment.state.cascade.filter(entry=>entry.face!=null).map(entry=>({resolutionCode:entry.resolution_code,outcomeCode:entry.outcome_code,face:entry.face})),
     effects:{applied:segment.state.trace,deferred:(segment.state.deferredEffects??[]).map(code=>({code,effect:config.effects[code]}))},
     currentStep:segment.state.cascade.length?segment.state.cascade.length-1:null};
    segment.state.narrative=narrative;
    result.narrative={...narrative,summary:narrative.summary?{...narrative.summary}:null};
   }
   await client.query('SELECT bb_game.settle_club_travel($1::uuid,$2::uuid,$3::integer,$4::jsonb,$5::integer,$6::jsonb,$7::jsonb)',
    [command.accountId,travelId,previous?.version??0,JSON.stringify(segment.state),segment.treasuryDelta,JSON.stringify(segment.rosterFatigue),segment.pending?null:JSON.stringify(result)]);
   return result;
  });
 }
 const manual=command=>execute(command);
 Object.defineProperty(manual,'automatic',{value:command=>execute(command,true)});
 return manual;
}
