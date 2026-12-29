import test from 'node:test';
import assert from 'node:assert/strict';
import {ComputationBudget} from '../dist/ai/v2/computation-budget.js';
import {directRecoveryAllowance,protectedActivationAllowance,individualEntitlement,hybridActivationAllowance} from '../dist/ai/v2/activation-budget.js';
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

test('direct recovery leaves affordable movement resources for future actors',()=>{
 const ledger=new ComputationBudget({...experimentalLimits(1000).budget,paths:159,checks:996,candidates:88,states:10});
 const allowance=directRecoveryAllowance(ledger,6);
 assert.equal(allowance.paths,99);assert.equal(allowance.checks,936);assert.equal(allowance.candidates,83);assert.equal(allowance.states,1);
 ledger.close();
});
test('direct recovery retains a rolling share when minimum reserves are unaffordable',()=>{
 const ledger=new ComputationBudget({...experimentalLimits(1000).budget,paths:6,checks:6,candidates:2});
 const allowance=directRecoveryAllowance(ledger,6);
 assert.equal(allowance.paths,1);assert.equal(allowance.checks,1);assert.equal(allowance.candidates,1);ledger.close();
});

test('hybrid allocation protects fixed initial entitlements even on retry',()=>{
 const initial=experimentalLimits(1000).budget,ledger=new ComputationBudget(initial),minimum=individualEntitlement(initial,11);
 assert.equal(minimum.paths,54);assert.equal(minimum.states,1);
 for(let actors=11;actors>0;actors--){
  for(const retry of [false,true]){
   const allowance=hybridActivationAllowance(ledger,minimum,actors,true,retry);
   const scope=ledger.child(allowance);
   for(const k of Object.keys(allowance))assert.ok(scope.take(k,allowance[k]));
   scope.close();
   for(const k of Object.keys(minimum))assert.ok(ledger.remaining(k)>=(actors-1)*minimum[k]);
  }
 }
 ledger.close();
});
