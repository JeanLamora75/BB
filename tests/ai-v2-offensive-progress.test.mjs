import test from 'node:test';
import assert from 'node:assert/strict';
import {remainingCarrierTurns,offensiveProgress} from '../dist/ai/v2/offensive-progress.js';
test('optimistic future turns exclude the spent activation',()=>{
 assert.equal(remainingCarrierTurns(0,8),0);
 assert.equal(remainingCarrierTurns(8,8),1);
 assert.equal(remainingCarrierTurns(9,8),2);
 assert.equal(remainingCarrierTurns(17,8),3);
 assert.equal(remainingCarrierTurns(1,0),null);
 assert.throws(()=>remainingCarrierTurns(-1,8));
});
test('blocked context does not generate progress',()=>{
 const r=offensiveProgress({blocked:true,side:0,match:{turnsPerHalf:8,turns:[8,7]}},[]);
 assert.equal(r.intents.length,0);
 assert.equal(r.diagnostics.futureTurnsAvailable,0);
 assert.equal(r.diagnostics.normal,false);
});
test('unknown clock is not treated as zero remaining turns',()=>{
 const r=offensiveProgress({blocked:true,side:0},[]);
 assert.equal(r.diagnostics.futureTurnsAvailable,null);
});
