import test from 'node:test';
import assert from 'node:assert/strict';
import {ComputationBudget,COMPUTATION_KINDS} from '../dist/ai/v2/computation-budget.js';
import {forfeitUnreportedDecision} from '../dist/ai/v2/experimental-budget.js';
const budget=()=>new ComputationBudget(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,10])));
test('atomic refusal does not consume any dimension',()=>{
 const b=budget();assert.equal(b.takeAll({paths:3,checks:11}),false);
 assert.equal(b.snapshot().used.paths,0);assert.equal(b.snapshot().denied.checks,1);
 b.close();
});
test('nested refusals and consumption propagate once',()=>{
 const b=budget(),c=b.child({paths:5}),g=c.child({paths:3});
 assert.equal(g.take('paths',2),true);assert.equal(g.take('paths',2),false);
 g.close();g.close();c.close();
 assert.equal(b.snapshot().used.paths,2);assert.equal(b.snapshot().denied.paths,1);
 assert.equal(b.remaining('paths'),8);b.close();
});
test('failed decision forfeits unreported allowance without double charging metered work',()=>{
 const b=budget(),c=b.child({paths:4,states:2,checks:5,draws:6});
 c.take('checks',2);c.take('paths',1);
 forfeitUnreportedDecision(c);c.close();
 assert.equal(b.snapshot().used.paths,4);assert.equal(b.snapshot().used.draws,6);
 assert.equal(b.snapshot().used.checks,2);assert.equal(b.snapshot().used.states,2);
 assert.equal(b.snapshot().reserved.paths,0);b.close();
});

import {ScriptedProjectionRng,ProjectionDrawRequired,ProjectionDrawLimit} from '../dist/match/projection-rng.js';
import {exploreProjection} from '../dist/ai/v2/projection-search.js';
test('scripted RNG counts consumed draws only',()=>{
 const rng=new ScriptedProjectionRng([{domain:6,value:2}],2);
 assert.equal(rng.uniform(6),2);
 assert.throws(()=>rng.uniform(6),ProjectionDrawRequired);
 assert.equal(rng.consumedDraws,1);
});
test('projection total draw cap preserves omitted probability',()=>{
 // Minimal fork double isolates the enumeration algorithm from regulatory setup.
 const source={forkForProjection(_seed,rng){return rng?{rng}:this;}};
 const p=exploreProjection(source,f=>f.rng.uniform(6),{replays:10,drawsPerReplay:2,frontier:6,draws:2});
 assert.equal(p.draws,2);
 assert.equal(p.outcomes.length,2);
 assert.ok(Math.abs(p.completedMass-2/6)<1e-9);
 assert.ok(Math.abs(p.completedMass+p.omittedMass-1)<1e-9);
 assert.equal(p.complete,false);
});
test('zero draw allowance refuses random work',()=>{
 const rng=new ScriptedProjectionRng([],0);
 assert.throws(()=>rng.uniform(6),ProjectionDrawLimit);
 assert.equal(rng.consumedDraws,0);
});

import {activationAllowance} from '../dist/ai/v2/activation-budget.js';
test('rolling activation shares preserve later actors and return unused resources',()=>{
 const b=budget();
 const c=b.child(activationAllowance(b,5));
 assert.equal(c.remaining('paths'),2);
 assert.equal(c.take('paths',3),false);
 c.take('paths',1);c.close();
 assert.equal(b.remaining('paths'),9);
 assert.equal(activationAllowance(b,4).paths,3);
 assert.equal(activationAllowance(b,0).paths,9);
 b.close();
});

test('urgent allowance is bounded by the turn balance',()=>{
 const b=budget();
 assert.equal(activationAllowance(b,5,true).paths,4);
 assert.equal(activationAllowance(b,1,true).paths,10);
 assert.equal(activationAllowance(b,5,false).paths,2);
 b.close();
});

import {viableActivationAllowance} from '../dist/ai/v2/activation-budget.js';
test('minimum viable share never exceeds available resources',()=>{
 const b=budget();
 const a=viableActivationAllowance(b,11);
 assert.equal(a.paths,10);assert.equal(a.candidates,8);
 for(const k of COMPUTATION_KINDS)assert.ok(a[k]<=b.remaining(k));
 const c=b.child(a);c.take('paths',3);c.close();
 assert.equal(b.remaining('paths'),7);
 b.close();
});
