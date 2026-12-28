import test from 'node:test';
import assert from 'node:assert/strict';
import {offensiveLane,offensiveFlanks} from '../dist/ai/v2/offensive-flanks.js';
test('lane boundaries match corridor map',()=>{
 assert.deepEqual([0,3,4,10,11,14].map(offensiveLane),['upper-wing','upper-wing','center','center','lower-wing','lower-wing']);
});
test('loose ball does not generate carrier flank intentions',()=>{
 const r=offensiveFlanks({ball:{kind:'loose',cell:10}},[]);
 assert.equal(r.intents.length,0);
 assert.equal(r.diagnostics.checks,0);
});
test('invalid flank budget is rejected',()=>{
 assert.throws(()=>offensiveFlanks({ball:{kind:'loose',cell:10}},[],-1));
});
