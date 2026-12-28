import test from 'node:test';
import assert from 'node:assert/strict';
import {receiverHorizon,offensiveTransfers} from '../dist/ai/v2/offensive-transfer.js';
test('unused receiver can advance in current turn',()=>{
 assert.deepEqual(receiverHorizon(8,8,true),{futureTurns:0,canReachNow:true});
 assert.deepEqual(receiverHorizon(8,8,false),{futureTurns:1,canReachNow:false});
});
test('reception in endzone requires no additional movement',()=>{
 assert.deepEqual(receiverHorizon(0,8,false),{futureTurns:0,canReachNow:true});
});
test('longer route needs future turns',()=>{
 assert.deepEqual(receiverHorizon(17,8,true),{futureTurns:2,canReachNow:false});
});
test('blocked context and invalid limits',()=>{
 assert.equal(offensiveTransfers({blocked:true},[]).intents.length,0);
 assert.throws(()=>offensiveTransfers({blocked:true},[],-1));
});
