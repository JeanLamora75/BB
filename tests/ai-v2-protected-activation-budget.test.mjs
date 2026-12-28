import test from 'node:test';
import assert from 'node:assert/strict';
import {ComputationBudget} from '../dist/ai/v2/computation-budget.js';
import {protectedActivationAllowance} from '../dist/ai/v2/activation-budget.js';
import {experimentalLimits} from '../dist/ai/v2/experimental-config.js';
test('retry preserves one tactical state per future actor',()=>{
 const ledger=new ComputationBudget(experimentalLimits(4096).budget);
 for(let actors=11;actors>0;actors--){
  const first=ledger.child(protectedActivationAllowance(ledger,actors,true));
  assert.ok(first.take('states',first.remaining('states')));first.close();
  if(actors>1&&ledger.remaining('states')>actors-1){
   const retry=ledger.child(protectedActivationAllowance(ledger,actors,true,true));
   assert.ok(retry.take('states',retry.remaining('states')));retry.close();
  }
  assert.ok(ledger.remaining('states')>=actors-1);
 }
 ledger.close();assert.ok(ledger.snapshot().used.states<=32);
});
test('one remaining state is available without increasing the budget',()=>{
 const ledger=new ComputationBudget({...experimentalLimits(4096).budget,states:1});
 assert.equal(protectedActivationAllowance(ledger,8).states,1);
 ledger.close();
});
