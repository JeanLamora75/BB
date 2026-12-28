import test from 'node:test';
import assert from 'node:assert/strict';
import { cell, TEAMS } from '../dist/index.js';
import { Drive } from '../dist/match/drive.js';
import { SearchBudget } from '../dist/ai/paths.js';
import { playOffensiveTurn } from '../dist/ai/v2/index.js';

function fixture(){
  const base=TEAMS[0];
  const team={...base,players:base.players.slice(0,2).map(p=>({...p,profile:{...p.profile,ma:6,skills:[]}}))};
  return new Drive({teams:[team,team],first:0,seed:42,weather:'nice',rerolls:[2,2],
    setup:[[{id:0,cell:cell(12,6)},{id:1,cell:cell(12,8)}],[{id:16,cell:cell(13,6)},{id:17,cell:cell(13,8)}]],
    kickoffPlacement:[[{id:0,cell:cell(5,7)},{id:1,cell:cell(5,10)}],[{id:16,cell:cell(8,7)},{id:17,cell:cell(20,12)}]],
    ballCell:cell(6,7)});
}
test('V2 real Drive ends an ordinary turn on exhausted budget',()=>{
  const d=fixture(),side=d.side;
  const r=playOffensiveTurn(d,new SearchBudget(0));
  assert.equal(r.reason,'budget-exhausted');assert.equal(r.ended,true);
  assert.equal(r.searchStop,'global-exhausted');assert.equal(r.decisions[0].searchAttempts[0].outcome,'budget-exhausted');
  assert.deepEqual(r.participation,{eligible:2,activated:0,rate:0,interrupted:false});
  assert.equal(r.used,0);assert.notEqual(d.side,side);d.assertConsistent();
});
test('V2 real Drive attempts nearby recovery within budget',()=>{
  const d=fixture(),budget=new SearchBudget(250);
  const r=playOffensiveTurn(d,budget,{half:1,turns:[1,0],score:[0,0],turnsPerHalf:8});
  assert.equal(r.decisions[0]?.decision.kind,'move');
  assert.equal(r.decisions[0]?.decision.intention,'RECOVER_BALL');
  const actors=new Set(d.events().filter(e=>e.type==='action-start').map(e=>e.data.player));
  assert.equal(r.participation.eligible,2);
  assert.equal(r.participation.activated,actors.size);
  assert.equal(r.participation.rate,actors.size/2);
  assert.ok(r.used<=250);assert.equal(r.used,budget.used);
  assert.equal(d.activation,null);d.assertConsistent();
});

test('V2 reserves budget between decisions and accounts for every search attempt',()=>{
  const d=fixture(),budget=new SearchBudget(250);
  const r=playOffensiveTurn(d,budget,{half:1,turns:[1,0],score:[0,0],turnsPerHalf:8});
  assert.equal(r.decisions[0].searchAttempts[0].limit,125);
  let total=0;
  for(const trace of r.decisions){
    const attempts=trace.searchAttempts;
    assert.ok(attempts.length>=1&&attempts.length<=3);
    let remaining=trace.budgetBefore;
    for(const a of attempts){assert.ok(a.limit<=remaining&&a.used<=a.limit);remaining-=a.used;total+=a.used;}
    assert.equal(remaining,trace.budgetAfter);
    assert.equal(attempts.at(-1).outcome,trace.decision.kind==='end'?trace.decision.reason:'action-found');
  }
  assert.equal(total,r.used);assert.equal(total,budget.used);assert.ok(total<=250);
});

import {createTacticalContext,TACTICAL_PARAMETERS} from '../dist/ai/tactics.js';
test('V2 traces selected tactic even when budget is exhausted',()=>{
 const match={half:1,turns:[1,0],score:[0,0],turnsPerHalf:8};
 const tactic=createTacticalContext({strategyId:'off_left',preferredFlank:'left',parameters:Object.fromEntries(TACTICAL_PARAMETERS.map(k=>[k,50]))});
 const a=playOffensiveTurn(fixture(),new SearchBudget(0),match);
 const b=playOffensiveTurn(fixture(),new SearchBudget(0),{...match,tactic});
 assert.equal(a.strategyId,undefined);assert.equal(b.strategyId,'off_left');
 assert.deepEqual(b.decisions,a.decisions);assert.equal(b.used,a.used);assert.equal(b.reason,a.reason);
});

import {decisionAllowance} from '../dist/ai/v2/index.js';
test('V2 ordinary offense reserves stable activation quanta without exceeding remaining budget',()=>{
 assert.deepEqual([4000,3000,2000,1000,0].map(n=>decisionAllowance(n,4000,8,true)),[1000,1000,1000,1000,0]);
 assert.equal(decisionAllowance(250,250,2,true),125);
 for(const initial of [0,1,250,500,1000,4000]){
  for(const remaining of [0,Math.floor(initial/2),initial]){
   for(const available of [0,1,2,4,11]){
    const limit=decisionAllowance(remaining,initial,available,true);
    assert.ok(Number.isInteger(limit)&&limit>=0&&limit<=remaining);
   }
  }
 }
});
test('V2 budget allocation preserves urgent and prepared action allowances',()=>{
 assert.equal(decisionAllowance(4000,4000,8,false),2000);
 assert.equal(decisionAllowance(4000,4000,8,true,'receiver'),4000);
 assert.equal(decisionAllowance(3000,4000,8,true,'breach'),2000);
 assert.equal(decisionAllowance(500,4000,1,true),500);
});

import {participationBudget} from '../dist/ai/v2/index.js';
test('V2 participation reserve shares the hard turn budget and releases it for urgent play',()=>{
 assert.deepEqual(participationBudget(1000,1000,11,0,11,false),{target:9,missing:9,reserve:400,primary:600,complementary:1000});
 assert.equal(participationBudget(1000,300,11,4,7,false).primary,0);
 assert.equal(participationBudget(1000,300,11,9,2,false).reserve,0);
 assert.equal(participationBudget(1000,300,11,0,11,true).primary,300);
 assert.equal(participationBudget(1000,300,11,4,0,false).reserve,0);
 assert.equal(participationBudget(1000,300,11,4,2,false).missing,5);
 for(const initial of [0,1,250,500,1000,2000,4000]){
  for(const remaining of [0,Math.floor(initial/2),initial]){
   const p=participationBudget(initial,remaining,11,3,8,false);
   assert.ok(p.reserve>=0&&p.primary>=0);
   assert.equal(p.primary+p.reserve,remaining);
   assert.equal(p.complementary,remaining);
  }
 }
});

test('V2 integrated reserve preserves turn accounting and engine consistency',()=>{
 const d=fixture();
 const r=playOffensiveTurn(d,new SearchBudget(250),{half:1,turns:[1,0],score:[0,0],turnsPerHalf:8});
 assert.ok(r.used<=250);
 assert.ok(r.participation.activated<=r.participation.eligible);
 assert.ok(r.decisions.every(t=>t.budgetAfter<=t.budgetBefore));
 d.assertConsistent();
});
