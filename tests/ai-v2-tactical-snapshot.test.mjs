import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,1,13,7)]});
test('snapshot shares maps and caches corridors without spending more budget',()=>{
 const v=view(),before=JSON.stringify(v),budget=new SearchBudget(100);
 budget.take();
 const session=new TacticalSnapshotSession(v,budget),a=session.snapshot(cell(10,7)),used=budget.used;
 const b=session.snapshot(cell(9,7)),c=session.snapshot(cell(10,7));
 assert.equal(a.geometry,b.geometry);assert.equal(a.control,b.control);
 assert.equal(a.own,b.own);assert.equal(a.threat,b.threat);
 assert.equal(a.corridor,c.corridor);
 assert.equal(c.diagnostics.corridorBuilds,2);assert.equal(c.diagnostics.corridorCacheHits,1);
 assert.equal(c.diagnostics.used,used-1);assert.equal(budget.used,used);
 assert.ok(used<=100);assert.equal(JSON.stringify(v),before);
});
test('zero budget preserves geometry and exposes incomplete searches',()=>{
 const s=new TacticalSnapshotSession(view(),new SearchBudget(0)).snapshot(null);
 assert.equal(s.diagnostics.used,0);
 assert.ok(s.diagnostics.own.unknown>0);
 assert.ok(s.diagnostics.opponent.unknown>0);
 assert.equal(s.diagnostics.threatTruncated,true);
 assert.equal(s.geometry.cells.length,390);
});
test('new decision does not reuse prior board and unavailable opponent is explicit',()=>{
 const v=view(),a=new TacticalSnapshotSession(v,new SearchBudget(0)).snapshot(null);
 const b=new TacticalSnapshotSession({...v,bonus:true,bonusEligible:[0]},new SearchBudget(0)).snapshot(null);
 assert.notEqual(a.geometry,b.geometry);
 assert.equal(b.diagnostics.opponent.available,false);
 assert.equal(b.diagnostics.threatContext,'unavailable');
});
