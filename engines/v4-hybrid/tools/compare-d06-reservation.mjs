import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DrefsanteDecisionExclusions} from '/tmp/r5-receiver/drefsante-action-availability.js';
import {prepareReceiverReservation} from '/tmp/r5-receiver/receiver-reservation.js';
import {receiverFixture} from './d06-fixture.mjs';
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
 if(actor!=='-'){positioning++;if(positioningMatch&&reservationMatch)positioningMatched++;}
 else {total++;if(positioningMatch&&reservationMatch)exact++;}
 console.log('D06_RESERVATION '+JSON.stringify({side,layout,threshold,actor,path,decision,expected,actual,reservationMatch,positioningMatch}));
}
console.log('D06 stationary decision and reservation '+exact+'/'+total);
console.log('D06 positioning actor (path not compared) '+positioningMatched+'/'+positioning);
assert.equal(total,188);assert.equal(positioning,22);
assert.equal(exact,total,'stationary reservation divergence');
assert.equal(positioningMatched,positioning,'positioning classification divergence');
