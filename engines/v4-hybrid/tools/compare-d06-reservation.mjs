import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
import {prepareReceiverReservation,chooseReceiverPositioning} from '/tmp/r5-receiver/receiver-reservation.js';
import {receiverFixture} from './d06-fixture.mjs';
import {ReachCache} from '/tmp/r5-receiver/reach-cache.js';
import {reconstructReachEdges} from '/tmp/r5-receiver/reach.js';
let validPaths=0,destinations=0,orderedPaths=0,reachOrdered=0;
let exact=0,total=0,positioning=0,positioningMatched=0;
const ids=set=>[...set].sort().join(',');
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(!line.startsWith('D06_OBS|'))continue;
 const [,sideText,layoutText,thresholdText,,,actor,path,general,block,receive]=line.split('|');
 const side=Number(sideText),layout=Number(layoutText),threshold=Number(thresholdText);
 const {t,r}=receiverFixture(side,layout);
 const exclusions=new DrefsanteDecisionExclusions();
 if(layout===36)exclusions.addException(r,'existing');
 if(layout===37)exclusions.addExceptionButNotForReceive(r,'existing');
 if(layout===38)exclusions.addExceptionButNotForBlock(r,'existing');
 const decision=prepareReceiverReservation(t,exclusions,threshold);
 const actual=[ids(exclusions.getExceptions()),ids(exclusions.getExceptionsExceptBlock()),ids(exclusions.getExceptionsExceptReceive())];
 const expected=[general,block,receive];
 const reservationMatch=JSON.stringify(actual)===JSON.stringify(expected);
 const positioningMatch=actor==='-'?decision.kind!=='positioning-required':decision.kind==='positioning-required'&&decision.playerId===actor;
 if(actor!=='-'){
  positioning++;if(positioningMatch&&reservationMatch)positioningMatched++;
  const cache=new ReachCache(),proposal=chooseReceiverPositioning(t,decision,threshold,{},cache);
  const native=path.split(',').map(Number),end=native.at(-1),origin=t.match.players.find(p=>p.id===actor).position;
  const index=q=>q.y*t.match.width+q.x;
  const actualPath=proposal?[index(origin),...proposal.action.path.map(e=>index(e.destination))]:[];
  const valid=!!proposal&&proposal.action.playerId===actor&&proposal.probability>=threshold&&proposal.action.path.length>0;
  if(valid)validPaths++;
  if(actualPath.at(-1)===end)destinations++;
  if(JSON.stringify(actualPath)===JSON.stringify(native))orderedPaths++;
  // Diagnostic only: this queries the expected destination to isolate R2 path
  // ordering from the independent choice of destination. It is not a V4 input.
  const node=cache.drefsante(t.match,actor).bestPaths.get(end);
  const atNative=node?[index(origin),...reconstructReachEdges(node).map(e=>index(e.destination))]:[];
  if(JSON.stringify(atNative)===JSON.stringify(native))reachOrdered++;
  console.log('D06_POSITION '+JSON.stringify({side,layout,threshold,native,actualPath,atNative,valid,probability:proposal?.probability,steps:proposal?.steps}));
 }
 else {total++;if(positioningMatch&&reservationMatch)exact++;}
 console.log('D06_RESERVATION '+JSON.stringify({side,layout,threshold,actor,path,decision,expected,actual,reservationMatch,positioningMatch}));
}
console.log('D06 stationary decision and reservation '+exact+'/'+total);
console.log('D06 positioning actor (path not compared) '+positioningMatched+'/'+positioning);
console.log('D06 legal positioning proposals '+validPaths+'/'+positioning);
console.log('D06 positioning destination '+destinations+'/'+positioning);
console.log('D06 positioning ordered path '+orderedPaths+'/'+positioning);
console.log('D06 R2 ordered path at native destination '+reachOrdered+'/'+positioning);
assert.equal(validPaths,positioning,'missing safe positioning proposal');
assert.equal(total,188);assert.equal(positioning,22);
assert.equal(exact,total,'stationary reservation divergence');
assert.equal(positioningMatched,positioning,'positioning classification divergence');
