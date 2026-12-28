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
