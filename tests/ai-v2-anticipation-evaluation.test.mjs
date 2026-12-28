import test from 'node:test';
import assert from 'node:assert/strict';
import {weightedInterval,anticipationBounds,evaluateAnticipation} from '../dist/ai/v2/anticipation-evaluation.js';
const match={half:1,turns:[2,1],score:[1,0],turnsPerHalf:8};
const limits={states:0,pathExpansions:0,perStatePaths:0};
test('missing mass is bounded, not normalized',()=>{
 const r=weightedInterval([{probability:.5,interval:{lower:1,upper:1}}],{lower:-1,upper:1});
 assert.deepEqual(r,{lower:0,upper:1});
});
test('same-turn bounds respect reference side',()=>{
 assert.deepEqual(anticipationBounds(match,0),{lower:0,upper:2});
 assert.deepEqual(anticipationBounds(match,1),{lower:-2,upper:0});
});
test('budget leaf remains uncertain',()=>{
 const r=evaluateAnticipation({kind:'leaf',reason:'budget',mass:1,depth:0,outcome:null},match,0,limits);
 assert.deepEqual(r.root.interval,{lower:0,upper:2});assert.equal(r.root.exact,false);
});
test('invalid probability rejected',()=>assert.throws(()=>weightedInterval([{probability:1.1,interval:{lower:0,upper:1}}],{lower:-1,upper:1})));
