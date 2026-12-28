import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {TacticalSnapshotSession} from '../dist/ai/v2/tactical-snapshot.js';
import {buildDestinationPool,diversifyDestinations} from '../dist/ai/v2/destination-pool.js';
import {classifySupportDestinations} from '../dist/ai/v2/support-destinations.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=(players,ball={kind:'held',player:0})=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball,players});
function pool(v,limit=128,budget=30000){return buildDestinationPool(v,new TacticalSnapshotSession(v,new SearchBudget(budget)).snapshot(v.players[0].cell),limit);}
test('obstructed cage retains retreat, receivers and collective clearance',()=>{
 const v=view([unit(0,0,10,7),unit(1,0,11,7),unit(2,0,9,6),unit(3,0,9,8),unit(4,0,15,2),unit(5,1,12,7)]);
 const before=JSON.stringify(v),p=pool(v,10000);
 assert.ok(p.entries.some(e=>e.carrier?.roles.includes('retreat')));
 assert.ok(p.entries.some(e=>e.receiver?.roles.includes('deep-receiver')&&e.receiver.roles.includes('wing')));
 assert.ok(p.entries.some(e=>e.support?.roles.includes('clear-carrier-lane')));
 assert.equal(JSON.stringify(v),before);
 const bounded=pool(v,16);
 assert.equal(bounded.diagnostics.actorsSelected,bounded.diagnostics.actorsAvailable);
 assert.ok(bounded.entries.length<=16&&bounded.diagnostics.selectionTruncated);
});
test('defensive alternatives include pressure and receiver coverage',()=>{
 const v=view([unit(0,0,10,9),unit(1,1,10,7),unit(2,1,6,7),unit(3,0,6,9)],{kind:'held',player:1});
 const p=pool(v,10000);
 assert.ok(p.entries.some(e=>e.defense?.roles.includes('pressure-carrier')));
 assert.ok(p.entries.some(e=>e.defense?.roles.includes('mark-receiver')));
});
test('zero search budget is distinguished from zero selection limit',()=>{
 const v=view([unit(0,0,10,7),unit(1,0,14,2)]);
 const a=pool(v,128,0),b=pool(v,0);
 assert.equal(a.entries.length,0);assert.ok(a.diagnostics.searchTruncated&&a.diagnostics.unknownCells>0);
 assert.equal(b.entries.length,0);assert.ok(b.diagnostics.selectionTruncated&&b.diagnostics.omitted>0);
});
const candidate=(player,at,roles=['reposition'])=>({player,at,roles,progress:1,enemyZones:0,localBalance:0,source:'reach-map',searchTruncated:false,path:{player,destination:at,steps:[{kind:'step',to:at}],spent:1,success:1,hasBall:roles.includes('touchdown')}});
test('scoring reservation does not consume another actor first slot',()=>{
 const td=candidate(0,25,['touchdown']),repeat=candidate(0,24),other=candidate(1,20);
 const r=diversifyDestinations([td,repeat,other],2);
 assert.deepEqual(r.selected,[td,other]);
});
test('loss-only support move keeps negative block change',()=>{
 const v=view([unit(0,0,2,2),unit(1,0,15,7),unit(2,1,16,7),unit(3,0,16,8)]);
 const c=candidate(3,cell(17,9));
 const d=classifySupportDestinations(v,{side:0,candidates:[c],truncated:false,unknownCells:0});
 assert.ok(d.some(e=>e.blockChanges.some(b=>b.attacker===1&&b.target===2&&b.before===2&&b.after===1)));
});
