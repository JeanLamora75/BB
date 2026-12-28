import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {assessSupport} from '../dist/ai/v2/coordination.js';
const p=(id,side,x,y,status='standing')=>({id,side,cell:cell(x,y),status});
test('V2 counts standing cage corners around intended destination',()=>{
 const view={side:0,players:[p(0,0,9,7),p(1,0,11,6),p(2,0,11,8,'prone'),p(16,1,10,8)]};
 const s=assessSupport(view,0,cell(10,7));
 assert.deepEqual(s.occupiedCorners,[cell(11,6)]);
 assert.equal(s.adjacentEnemies,1);
 assert.ok(s.openCorners.includes(cell(9,6)));
});
test('V2 does not count carrier as external support',()=>{
 const s=assessSupport({side:0,players:[p(0,0,9,7)]},0,cell(10,7));
 assert.equal(s.coveredApproaches,0);assert.equal(s.exposedApproaches,8);
});
test('V2 support geometry respects pitch boundary',()=>{
 const s=assessSupport({side:0,players:[p(0,0,9,0)]},0,cell(10,0));
 assert.equal(s.openCorners.length,2);assert.equal(s.exposedApproaches,5);
});

import {chooseSupport} from '../dist/ai/v2/coordination.js';
import {SearchBudget} from '../dist/ai/paths.js';
test('V2 support respects exhausted budget',()=>{
 const view={side:0,players:[p(0,0,9,7),p(1,0,8,6)]};
 const carrier={player:0,destination:cell(10,7),steps:[{kind:'step',to:cell(10,7)}]};
 assert.equal(chooseSupport(view,carrier,new SearchBudget(0)),null);
});

import {chooseOffense} from '../dist/ai/v2/offense.js';
const supportView=()=>({side:0,attackX:25,blocked:false,turnover:false,activation:null,bonus:false,used:[],weather:'nice',ball:{kind:'held',player:0},players:[{...p(0,0,10,7),activated:true,player:{profile:{ma:6,ag:3,st:3,skills:[]}}},{...p(1,0,8,6),activated:false,player:{profile:{ma:6,ag:3,st:3,skills:[]}}}]});
test('V2 supports an activated carrier even after earlier preparation',()=>{
 const v=supportView(),budget=new SearchBudget(1000);
 const decision=chooseOffense(v,budget,false);
 assert.equal(decision.kind,'move');assert.equal(decision.intention,'PROTECT_BALL');
 assert.equal(decision.path.player,1);assert.equal(decision.path.success,1);assert.equal(decision.supportFor,cell(10,7));
 const after={...v,players:v.players.map(q=>q.id===1?{...q,cell:decision.path.destination,activated:true}:q)};
 assert.ok(assessSupport(after,0,cell(10,7)).exposedApproaches<assessSupport(v,0,cell(10,7)).exposedApproaches);
 assert.equal(chooseOffense(after,new SearchBudget(1000),false).reason,'no-useful-action');
 assert.ok(budget.used<=1000);
});
test('V2 post-progression support respects zero budget',()=>{
 assert.deepEqual(chooseOffense(supportView(),new SearchBudget(0),false),{kind:'end',reason:'budget-exhausted'});
});

import {chooseCorridor} from '../dist/ai/v2/coordination.js';
test('V2 corridor preparation requires strict progress and respects budget',()=>{
 const v=supportView();v.players[0].activated=false;v.players[1].cell=cell(11,7);
 const budget=new SearchBudget(1000);
 assert.equal(chooseCorridor(v,0,15,budget),null);
 assert.ok(budget.used<=1000);
 assert.equal(chooseCorridor(v,0,0,new SearchBudget(0)),null);
 v.players[1].activated=true;
 const unavailable=new SearchBudget(1000);
 assert.equal(chooseCorridor(v,0,0,unavailable),null);assert.equal(unavailable.used,0);
});

test('V2 corridor clearance opens a certain route through an allied obstruction',()=>{
 const v=supportView();v.players[0].activated=false;v.players[0].player.profile.ma=1;
 v.players[1].cell=cell(11,7);v.players[1].player.profile.ma=1;
 const budget=new SearchBudget(1000),c=chooseCorridor(v,0,0,budget);
 assert.ok(c);assert.equal(c.path.player,1);assert.equal(c.path.success,1);assert.equal(c.destination,cell(11,7));
 assert.ok(budget.used<=1000);
 assert.deepEqual(chooseCorridor(v,0,0,new SearchBudget(1000)),c);
});
test('V2 corridor preparation rejects loose ball',()=>{
 const v=supportView();v.players[0].activated=false;v.players[1].cell=cell(11,7);v.ball={kind:'loose',cell:cell(10,7)};
 const budget=new SearchBudget(1000);assert.equal(chooseCorridor(v,0,0,budget),null);assert.equal(budget.used,0);
});
