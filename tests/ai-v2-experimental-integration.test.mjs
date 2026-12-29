import test from 'node:test';
import assert from 'node:assert/strict';
import {labConfig} from '../dist/lab/config.js';
import {TEAMS} from '../dist/index.js';
import {experimentalLimits} from '../dist/ai/v2/experimental-config.js';
import {ComputationBudget} from '../dist/ai/v2/computation-budget.js';
import {reserveDecision} from '../dist/ai/v2/experimental-budget.js';
import {experimentalCombatPolicy} from '../dist/ai/v2/experimental-combat-policy.js';

test('V2X is explicit and independently selectable',()=>{
 const base={teams:[TEAMS[0].id,TEAMS[1].id],levels:['A','B'],seed:42,receiver:0};
 assert.equal(labConfig(base).versions,undefined);
 for(const versions of [['V2X','V1'],['V2','V2X'],['V2X','V2X']]){
  assert.deepEqual(labConfig({...base,versions,v2Budgets:[250,1000]}).versions,versions);
 }
 assert.throws(()=>labConfig({...base,versions:['V3','V1']}));
});
test('experimental preset deterministic and fallback reserve protected',()=>{
 const limits=experimentalLimits(250);
 assert.deepEqual(limits,experimentalLimits(250));
 const ledger=new ComputationBudget(limits.budget);
 const fallback=ledger.child(limits.fallback);
 const reservation=reserveDecision(ledger,limits.offense);
 assert.ok(reservation.limits.regeneration.pathExpansions+reservation.limits.evaluation.pathExpansions<=250-fallback.remaining('paths'));
 reservation.scope.close();fallback.close();
 assert.equal(ledger.remaining('paths'),250);
 ledger.close();
});
test('policy prioritizes legal skill retry and never spends on successful check',()=>{
 const c={failed:true,options:['decline','skill','team'],objectives:['score'],successOnRetry:5/6,context:{lastTurn:false,resources:{rerollStock:2}}};
 assert.equal(experimentalCombatPolicy.retry(c),'skill');
 assert.equal(experimentalCombatPolicy.retry({...c,failed:false}),'decline');
 assert.equal(experimentalCombatPolicy.retry({...c,options:['decline']}),'decline');
});

test('V2X mission orientation survives offensive and defensive budget reservation',()=>{
 for(const paths of [1,250,1000,4000]){
  const limits=experimentalLimits(paths);
  for(const phase of ['offense','defense']){
   assert.equal(limits[phase].regeneration.orientMissions,true);
   const ledger=new ComputationBudget(limits.budget);
   const reservation=reserveDecision(ledger,limits[phase]);
   assert.equal(reservation.limits.regeneration.orientMissions,true);
   assert.ok(reservation.limits.regeneration.pathExpansions+reservation.limits.evaluation.pathExpansions<=paths);
   reservation.scope.close();
   assert.equal(ledger.remaining('paths'),paths);
   ledger.close();
  }
 }
});
