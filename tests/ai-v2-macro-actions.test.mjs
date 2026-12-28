import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {generateMovementMacros,validMacroPath} from '../dist/ai/v2/macro-actions.js';
const unit=(id,side,x,y,status='standing')=>({id,side,cell:cell(x,y),status,activated:false,spent:0,player:{profile:{ma:3,ag:3,st:3,skills:[]}}});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,24,7),unit(1,0,10,7,'prone'),unit(2,1,11,7)]});
const path=(player,destination,steps,spent,hasBall=false,success=1)=>({player,destination,steps,spent,hasBall,success});
const pool=(...paths)=>({entries:paths.map(p=>({candidate:{player:p.player,at:p.destination,path:p,searchTruncated:false},carrier:null,receiver:null,support:null,defense:null})),diagnostics:{searchTruncated:false,selectionTruncated:false,unknownCells:0}});
test('touchdown and stand preserve provenance and costs',()=>{
 const v=view(),before=JSON.stringify(v),p=pool(path(0,cell(25,7),[{kind:'step',to:cell(25,7)}],1,true),path(1,cell(10,7),[{kind:'stand'}],3));
 const r=generateMovementMacros(v,p);
 assert.deepEqual(r.actions.map(a=>a.kind),['move','move','end-turn']);
 assert.deepEqual(r.actions[0].outcomes,['touchdown']);assert.deepEqual(r.actions[1].outcomes,['stand']);
 assert.equal(r.actions[0].destination,p.entries[0]);assert.equal(JSON.stringify(v),before);
});
test('recovery and invalid structural paths',()=>{
 const v=view();v.ball={kind:'loose',cell:cell(23,7)};
 const p=path(0,cell(23,7),[{kind:'step',to:cell(23,7)}],1,true,.8);
 assert.deepEqual(generateMovementMacros(v,pool(p)).actions[0].outcomes,['recover']);
 assert.equal(validMacroPath(v,path(1,cell(11,7),[{kind:'stand'},{kind:'step',to:cell(11,7)}],4)),false);
 assert.equal(validMacroPath(v,{...p,spent:2}),false);
});
test('turnover permits end turn, pending and special phases do not',()=>{
 const v=view();
 assert.deepEqual(generateMovementMacros({...v,turnover:true},pool()).actions,[{kind:'end-turn',reason:'turnover'}]);
 for(const patch of [{blocked:true},{bonus:true},{activation:{id:0,action:'move'}}])assert.equal(generateMovementMacros({...v,...patch},pool()).actions.length,0);
});
