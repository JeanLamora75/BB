import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateConsequences,compareConsequences} from '../dist/ai/v2/action-evaluation.js';
const state=(value,reference=0)=>({reference,value,teams:[]});
const baseline=state(.4),end={kind:'end-turn',reason:'choice'},move={kind:'move'};
const candidate=(action,...pairs)=>({action,outcomes:pairs.map(([probability,value])=>({probability,evaluation:value===null?null:state(value)}))});
test('all outcomes matter and end turn uses its supplied successor',()=>{
 const r=compareConsequences(baseline,[candidate(move,[.8,1],[.2,-1]),candidate(end,[1,.7])]);
 assert.ok(Math.abs(r.evaluations[0].expected-.6)<1e-9);
 assert.equal(r.best.action.kind,'end-turn');
 assert.ok(r.comparisons[0].advantageOverEndTurn<0);
});
test('missing mass is not renormalized into a complete expectation',()=>{
 const r=evaluateConsequences(baseline,candidate(move,[.7,1],[.1,null]));
 assert.equal(r.expected,null);assert.equal(r.conditionalKnownMean,1);
 assert.ok(Math.abs(r.omittedMass-.2)<1e-9);
 assert.ok(Math.abs(r.unvaluedMass-.1)<1e-9);
 assert.equal(compareConsequences(baseline,[candidate(move,[.7,1]),candidate(end,[1,.2])]).best,null);
});
test('reject invalid distributions and mixed references',()=>{
 assert.throws(()=>evaluateConsequences(baseline,candidate(move,[.8,1],[.4,0])),RangeError);
 assert.throws(()=>evaluateConsequences(baseline,candidate(move,[-.1,1])),RangeError);
 assert.throws(()=>evaluateConsequences(baseline,{action:move,outcomes:[{probability:1,evaluation:state(1,1)}]}));
});
test('no fabricated end-turn baseline or winner',()=>{
 const r=compareConsequences(baseline,[candidate(move,[1,1])]);
 assert.equal(r.endTurn,null);assert.equal(r.best,null);
 assert.equal(r.comparisons[0].advantageOverEndTurn,null);
});
