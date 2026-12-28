import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {generateFoulMacros,macroResources} from '../dist/ai/v2/foul-macros.js';
const unit=(id,side,x,y,status='standing')=>({id,side,cell:cell(x,y),status,activated:false,player:{profile:{ma:3,ag:3,st:3,av:8,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],teamRerollAvailable:true,weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,1,11,7,'prone'),unit(2,0,11,8),unit(3,1,13,7,'stunned')]});
const pool=(...paths)=>({entries:paths.map(path=>({candidate:{player:path.player,at:path.destination,path,searchTruncated:false}})),diagnostics:{searchTruncated:false,selectionTruncated:false}});
test('stationary foul uses projected assists and conditional detection',()=>{
 const v=view(),before=JSON.stringify(v),r=generateFoulMacros(v,pool(),[1,0]);
 const a=r.actions.find(a=>a.player===0&&a.target===1);
 assert.deepEqual(a.offensive,[2]);assert.equal(a.armorBreakWithoutReroll,15/36);
 assert.ok(Math.abs(a.detectionWithoutBribe-(6+12/6)/36)<1e-12);
 assert.equal(a.bribes,1);assert.equal(JSON.stringify(v),before);
});
test('mobile foul and collective resource restrictions',()=>{
 const v=view(),p={player:2,destination:cell(12,8),steps:[{kind:'step',to:cell(12,8)}],spent:1,success:1,hasBall:false};
 assert.ok(generateFoulMacros(v,pool(p)).actions.some(a=>a.player===2&&a.target===3&&a.targetStatus==='stunned'));
 assert.equal(generateFoulMacros({...v,used:['foul']},pool(p)).actions.length,0);
 assert.equal(generateFoulMacros({...v,bonus:true},pool(p)).actions.length,0);
 assert.equal(macroResources(v).bribes,null);
 assert.equal(macroResources({...v,used:['blitz','pass']}).blitz,false);
});
