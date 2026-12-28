import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {DecisionPathCache} from '../dist/ai/v2/path-cache.js';
import {buildReachMap} from '../dist/ai/v2/reach-map.js';

const unit=(id,side,x,y,extra={})=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,skills:[]}},...extra});
const view=()=>({side:0,attackX:25,blocked:false,turnover:false,bonus:false,activation:null,weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,0,12,7,{activated:true}),unit(2,1,20,7)]});

test('reach: forward, backward and lateral destinations, occupied cell',()=>{
 const v=view(),before=JSON.stringify(v),budget=new SearchBudget(10000);
 const map=buildReachMap(v,budget);
 const p=map.players[0];
 for(const at of [cell(9,7),cell(11,7),cell(10,8)]){
  assert.equal(p.cells[at].status,'reachable');
  assert.ok(p.cells[at].paths.some(r=>r.success===1&&r.spent===1));
 }
 assert.equal(p.cells[cell(12,7)].status,'not-found');
 assert.equal(map.players[1].cells[0].status,'ineligible');
 assert.equal(map.players.length,2);
 assert.equal(map.expanded,budget.used);
 assert.equal(JSON.stringify(v),before);
});

test('reach: zero budget is unknown, not unreachable',()=>{
 const map=buildReachMap(view(),new SearchBudget(0));
 assert.equal(map.truncated,true);
 assert.equal(map.expanded,0);
 assert.equal(map.players[0].cells[cell(9,7)].status,'unknown');
 assert.equal(map.players[0].cells[cell(0,0)].theoretical,false);
});

test('reach: shared decision cache and bounded fair allocation',()=>{
 const v=view();v.players[1].activated=false;
 const cache=new DecisionPathCache(),budget=new SearchBudget(20);
 const a=buildReachMap(v,budget,cache);
 assert.ok(a.expanded<=20);
 assert.ok(a.players.every(p=>p.exhausted));
 const b=buildReachMap(v,new SearchBudget(20),cache);
 assert.ok(cache.hits>=1);
 assert.ok(b.expanded<=20);
});
