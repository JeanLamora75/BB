import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,SKILLS} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {assessRedistribution,flankPressure} from '../dist/ai/v2/redistribution.js';
import {chooseTransfer} from '../dist/ai/v2/transfer.js';
import {chooseOffense} from '../dist/ai/v2/offense.js';
import {executeDefensiveBlock} from '../dist/ai/v2/executor.js';

const unit=(id,side,x,y,role='lineman')=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,leapUsed:false,dodgeUsed:false,player:{profile:{role,ma:6,st:3,ag:4,skills:[SKILLS.Catch,SKILLS.Pass]}}});
const board=(attackX=25)=>{
 const x=n=>attackX===25?n:25-n;
 return {side:0,attackX,weather:'nice',ball:{kind:'held',player:1},players:[unit(1,0,x(10),7),unit(2,0,x(9),8,'blitzer')],activation:null,used:['pass'],bonus:false,bonusEligible:[],blocked:false,turnover:false,match:{half:1,turns:[4,4],score:[0,0],turnsPerHalf:8}};
};
test('redistribution evaluates backward reception and positive certain net progress in both directions',()=>{
 for(const attackX of [25,0]){
  const v=board(attackX),budget=new SearchBudget(4000);
  const snapshot=JSON.stringify(v);
  const plan=assessRedistribution(v,2,budget);
  assert.ok(plan);
  assert.equal(plan.advance,-1);
  assert.equal(plan.role,'blitzer');
  assert.ok(plan.projectedGain>0);
  assert.equal(plan.route.success,1);
  assert.equal(plan.route.hasBall,true);
  assert.equal(JSON.stringify(v),snapshot);
  assert.ok(budget.used<=budget.limit);
  assert.equal(chooseTransfer(v,new SearchBudget(4000)),null);
  const transfer=chooseTransfer(v,new SearchBudget(4000),undefined,undefined,true);
  assert.equal(transfer?.kind,'handoff');
  assert.equal(transfer.target,2);
  assert.ok(transfer.projectedGain>0);
  assert.ok(transfer.success>=0.75);
 }
});
test('redistribution excludes marked or activated receivers and respects budget',()=>{
 const v=board();
 for(const limit of [0,1,8,64,4000]){
  const a=new SearchBudget(limit),b=new SearchBudget(limit);
  assert.deepEqual(assessRedistribution(v,2,a),assessRedistribution(v,2,b));
  assert.equal(a.used,b.used);assert.ok(a.used<=limit);
 }
 v.players[1].activated=true;
 assert.equal(assessRedistribution(v,2,new SearchBudget(4000)),null);
 v.players[1].activated=false;
 v.players.push(unit(16,1,9,9));
 assert.equal(assessRedistribution(v,2,new SearchBudget(4000)),null);
 assert.equal(chooseTransfer(v,new SearchBudget(4000),undefined,undefined,true),null);
});
test('flank pressure distinguishes open corridors and mirrors attack direction',()=>{
 for(const attackX of [25,0]){
  const v=board(attackX),x=n=>attackX===25?n:25-n;
  v.players.push(unit(16,1,x(12),7));
  assert.ok(flankPressure(v,cell(x(10),7))>flankPressure(v,cell(x(10),2)));
  assert.equal(flankPressure(v,cell(x(10),2)),0);
 }
});
test('certain touchdown retains priority during critical stagnation and reception follow-up',()=>{
 const v=board();v.players[0].cell=cell(24,7);
 const d=chooseOffense(v,new SearchBudget(1000),true,undefined,undefined,undefined,undefined,true,3,true,false);
 assert.equal(d.intention,'SCORE');assert.equal(d.path.success,1);
});
test('attrition executor refuses to activate own ball carrier for complementary block',()=>{
 const v=board();v.players.push(unit(16,1,11,7));
 const d={side:0,tacticalView:()=>v,begin(){assert.fail('unexpected activation');}};
 assert.equal(executeDefensiveBlock(d,{kind:'block',intention:'ATTRITION_BLOCK',player:1,target:16,success:0.75,turnover:1/9}).reason,'invalidated');
});
