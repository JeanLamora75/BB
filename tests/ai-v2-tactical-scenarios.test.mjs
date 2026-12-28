import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
import {orientCell} from '../dist/ai/v2/tactical-map.js';
const unit=(id,side,x,y,extra={})=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}},...extra});
const view=players=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players});
const snap=(v,n=20000)=>new TacticalSnapshotSession(v,new SearchBudget(n)).snapshot(v.players[0].cell);
test('static cage: central obstruction, alternative wing and useful retreat geometry',()=>{
 const v=view([unit(0,0,10,7),unit(1,0,9,6),unit(2,0,9,8),unit(3,0,11,6),unit(4,0,11,8),unit(5,1,12,7)]);
 const before=JSON.stringify(v),s=snap(v);
 assert.equal(s.corridor.cells[cell(11,7)].open,false);
 assert.equal(s.corridor.cells[cell(9,7)].progress,-1);
 assert.equal(s.corridor.cells[cell(9,7)].connected,true);
 assert.ok(s.own.players[0].cells[cell(9,7)].paths.some(p=>p.success===1));
 assert.equal(s.corridor.cells[cell(18,1)].connected,true);
 assert.equal(JSON.stringify(v),before);
});
test('deep receiver and local numerical advantage are visible independently',()=>{
 const s=snap(view([unit(0,0,10,7),unit(1,0,18,2),unit(2,0,10,8),unit(3,1,12,7)]));
 assert.equal(s.corridor.cells[cell(18,2)].progress,8);
 assert.ok(s.corridor.cells[cell(19,2)].arrivals.some(a=>a.player===1));
 assert.equal(s.control.players.find(p=>p.player===1).isolated,true);
 assert.equal(s.control.cells[cell(10,7)].balance,1);
});
test('unmarked carrier is not necessarily safe from next-turn blitz',()=>{
 const s=snap(view([unit(0,0,10,7),unit(1,1,13,7)]));
 assert.equal(s.geometry.cells[cell(10,7)].zones[1].length,0);
 assert.ok(s.threat.blitzes.some(t=>t.target===0&&t.approach===1&&t.knockdown>0));
});
test('mirror geometry and zero-budget uncertainty survive aggregation',()=>{
 const v=view([unit(0,0,10,7),unit(1,1,13,7)]);
 const a=snap(v,0),b=snap({...v,attackX:0,players:v.players.map(p=>({...p,cell:orientCell(p.cell,0)}))},0);
 assert.ok(a.diagnostics.own.unknown>0);
 assert.equal(a.diagnostics.threatTruncated,true);
 for(const c of a.corridor.cells)assert.deepEqual({...b.corridor.cells[orientCell(c.at,0)],at:c.at},c);
});
test('unsupported stand-up is not advertised as an eligible move',()=>{
 const v=view([unit(0,0,10,7,{status:'prone',player:{profile:{ma:2,ag:3,st:3,skills:[]}}})]);
 const s=snap(v,0);
 assert.ok(s.own.players[0].cells.every(c=>c.status==='ineligible'));
});
