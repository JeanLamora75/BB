import test from 'node:test';
import assert from 'node:assert/strict';
import {ScriptedProjectionRng,ProjectionDrawRequired} from '../dist/match/projection-rng.js';
import {exploreProjection} from '../dist/ai/v2/projection-search.js';
test('block faces retain double push weight through uniform slots',()=>{
 const faces=Array.from({length:6},(_,value)=>new ScriptedProjectionRng([{domain:6,value}],1).block());
 assert.deepEqual(faces,[0,1,2,2,3,4]);
 assert.throws(()=>new ScriptedProjectionRng([],1).die(6),ProjectionDrawRequired);
});
const source={forkForProjection(_seed,rng){return rng?{rng}:this}};
test('complete two-draw distribution',()=>{
 const r=exploreProjection(source,d=>d.rng.die(2)+d.rng.die(2),{replays:7,drawsPerReplay:2,frontier:4});
 assert.equal(r.complete,true);assert.equal(r.completedMass,1);
 assert.equal(r.outcomes.length,4);assert.equal(r.outcomes.filter(o=>o.result===3).reduce((s,o)=>s+o.probability,0),.5);
});
test('limits preserve omitted mass and errors propagate',()=>{
 for(const limits of [{replays:0,drawsPerReplay:2,frontier:4},{replays:7,drawsPerReplay:0,frontier:4},{replays:7,drawsPerReplay:2,frontier:1}]){
  const r=exploreProjection(source,d=>d.rng.die(2),limits);
  assert.equal(r.complete,false);assert.ok(Math.abs(r.completedMass+r.omittedMass-1)<1e-9);
 }
 assert.throws(()=>exploreProjection(source,()=>{throw new Error('regulatory error')},{replays:1,drawsPerReplay:2,frontier:4}),/regulatory error/);
});
