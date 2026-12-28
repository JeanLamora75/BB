import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {classifyDefensiveDestinations} from '../dist/ai/v2/defensive-destinations.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,blocked:false,turnover:false,bonus:false,activation:null,weather:'nice',ball:{kind:'held',player:1},players:[unit(0,0,10,9),unit(1,1,10,7),unit(2,1,6,7),unit(3,0,6,9)]});
const candidate=(player,x,y)=>({player,at:cell(x,y),path:{player,destination:cell(x,y),steps:[{kind:'step',to:cell(x,y)}],spent:1,success:1,hasBall:false},roles:['reposition'],progress:0,enemyZones:0,localBalance:0,source:'reach-map',searchTruncated:false});
const classify=(v,...candidates)=>classifyDefensiveDestinations(v,{side:0,candidates,truncated:false,unknownCells:0});
test('carrier pressure and receiver marking are separate contributions',()=>{
 const v=view(),before=JSON.stringify(v),d=classify(v,candidate(0,9,8),candidate(3,6,8));
 assert.ok(d.some(c=>c.roles.includes('pressure-carrier')&&c.carrierPressureGain===1));
 assert.ok(d.some(c=>c.roles.includes('mark-receiver')&&c.markedReceivers.includes(2)));
 assert.equal(JSON.stringify(v),before);
});
test('screen gains retain lost coverage',()=>{
 const d=classify(view(),candidate(0,9,8));
 assert.ok(d.length&&d[0].coveredLanes.length>0);
 assert.ok(Array.isArray(d[0].lostLanes));
});
test('loose ball recovery preparation is not possession',()=>{
 const v={...view(),ball:{kind:'loose',cell:cell(10,11)}};
 v.players[0].cell=cell(10,7);v.players[1].cell=cell(14,7);
 const d=classify(v,candidate(0,10,9));
 assert.ok(d.some(c=>c.roles.includes('recovery-ready')&&!c.candidate.path.hasBall));
});
