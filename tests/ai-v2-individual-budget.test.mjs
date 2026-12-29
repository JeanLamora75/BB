import test from 'node:test';
import assert from 'node:assert/strict';
import {ComputationBudget,COMPUTATION_KINDS} from '../dist/ai/v2/computation-budget.js';
import {IndividualBudgetPool} from '../dist/ai/v2/individual-budget.js';
test('named wallets persist, isolate actors and return unused credits',()=>{
 const initial=Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,1000]));
 const ledger=new ComputationBudget(initial),pool=new IndividualBudgetPool(ledger,[1,2],initial);
 assert.equal(ledger.remaining('paths'),400);
 const a=pool.individual(1,{paths:300});assert.ok(a.take('paths',100));a.close();
 const again=pool.individual(1,{paths:300});assert.equal(again.remaining('paths'),200);again.close();
 const b=pool.individual(2,{paths:300});assert.equal(b.remaining('paths'),300);b.close();
 pool.retire(1);assert.equal(ledger.remaining('paths'),600);
 const collective=pool.collective({paths:1000});assert.equal(collective.remaining('paths'),600);collective.close();
 pool.close();ledger.close();assert.equal(ledger.snapshot().used.paths,100);assert.equal(ledger.snapshot().remaining.paths,900);
});

test('newly eligible actor uses bounded collective resources without minting credits',()=>{
 const initial=Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,1000]));
 const ledger=new ComputationBudget(initial),pool=new IndividualBudgetPool(ledger,[1,2],initial);
 const a=pool.individual(3,{paths:1000});assert.equal(a.remaining('paths'),300);assert.ok(a.take('paths',300));a.close();
 const b=pool.individual(3,{paths:1000});assert.equal(b.remaining('paths'),100);b.close();
 pool.close();ledger.close();assert.equal(ledger.snapshot().used.paths,300);
});
