import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {generateTransferMacros} from '../dist/ai/v2/transfer-macros.js';
const unit=(id,side,x,y,activated=false)=>({id,side,cell:cell(x,y),status:'standing',activated,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,0,11,8,true),unit(2,0,19,7),unit(3,1,15,7)]});
const pool=(...paths)=>({entries:paths.map(path=>({candidate:{player:path.player,at:path.destination,path,searchTruncated:false}})),diagnostics:{searchTruncated:false,selectionTruncated:false}});
test('stationary transfers include activated receiver and interception candidates',()=>{
 const v=view(),before=JSON.stringify(v),r=generateTransferMacros(v,pool());
 assert.ok(r.actions.some(a=>a.kind==='handoff'&&a.target===1&&a.receiverActivated));
 assert.ok(r.actions.some(a=>a.kind==='pass'&&a.target===2&&a.interceptors.includes(3)));
 assert.equal(JSON.stringify(v),before);
 assert.equal(r.diagnostics.passChartQualified,false);
});
test('movement and pickup can precede transfer',()=>{
 const v=view();v.ball={kind:'loose',cell:cell(10,8)};
 const p={player:0,destination:cell(10,8),steps:[{kind:'step',to:cell(10,8)}],spent:1,success:.8,hasBall:true};
 const r=generateTransferMacros(v,pool(p));
 assert.ok(r.actions.some(a=>a.kind==='handoff'&&a.target===1&&a.recoveredBall&&a.movementSuccess===.8));
 assert.ok(r.actions.some(a=>a.kind==='pass'&&a.recoveredBall));
});
test('weather, consumed resources and scoring stop constrain transfers',()=>{
 const v=view();
 assert.ok(!generateTransferMacros({...v,weather:'blizzard'},pool()).actions.some(a=>a.range==='long'||a.range==='bomb'));
 assert.ok(!generateTransferMacros({...v,used:['pass']},pool()).actions.some(a=>a.kind==='pass'));
 assert.equal(generateTransferMacros({...v,used:['pass','handoff']},pool()).actions.length,0);
 v.players[0].cell=cell(24,7);
 const p={player:0,destination:cell(25,7),steps:[{kind:'step',to:cell(25,7)}],spent:1,success:1,hasBall:true};
 assert.ok(!generateTransferMacros(v,pool(p)).actions.some(a=>a.path===p));
});
