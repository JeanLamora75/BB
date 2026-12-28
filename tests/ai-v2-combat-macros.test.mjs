import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {generateCombatMacros} from '../dist/ai/v2/combat-macros.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,1,11,7),unit(2,0,11,8),unit(3,0,15,7),unit(4,1,19,7)]});
const pool=(...paths)=>({entries:paths.map(path=>({candidate:{player:path.player,at:path.destination,path,searchTruncated:false}})),diagnostics:{searchTruncated:false,selectionTruncated:false}});
test('stationary block and blitz use engine assists, even with own ball',()=>{
 const v=view(),before=JSON.stringify(v),r=generateCombatMacros(v,pool());
 const a=r.actions.find(a=>a.kind==='block'&&a.player===0&&a.target===1);
 assert.equal(a.plan.dice,2);assert.equal(a.terminalCost,0);
 assert.ok(r.actions.some(a=>a.kind==='blitz'&&a.player===0&&a.target===1&&a.path.steps.length===0));
 assert.equal(JSON.stringify(v),before);
});
test('mobile blitz pays extra GFI and respects weather and resource',()=>{
 const v=view(),path={player:3,destination:cell(18,7),steps:[16,17,18].map(x=>({kind:'step',to:cell(x,7)})),spent:3,success:1,hasBall:false};
 const find=v=>generateCombatMacros(v,pool(path)).actions.find(a=>a.kind==='blitz'&&a.player===3&&a.target===4);
 assert.equal(find(v).terminalGfi,2);assert.equal(find(v).terminalCost,1);
 assert.equal(find({...v,weather:'blizzard'}).terminalGfi,3);
 assert.equal(find({...v,used:['blitz']}),undefined);
});
test('no terminal blitz when all movement points consumed',()=>{
 const v=view();v.players[4].cell=cell(21,7);
 const path={player:3,destination:cell(20,7),steps:[16,17,18,19,20].map(x=>({kind:'step',to:cell(x,7)})),spent:5,success:.6,hasBall:false};
 assert.ok(!generateCombatMacros(v,pool(path)).actions.some(a=>a.player===3&&a.target===4));
});
