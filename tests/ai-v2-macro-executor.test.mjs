import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {executeMacro} from '../dist/ai/v2/macro-executor.js';
function fixture(patch={}){
 const v={side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:[],weather:'nice',ball:{kind:'held',player:0},players:[{id:0,side:0,cell:cell(10,7),status:'standing',activated:false,spent:0,player:{profile:{ma:3,ag:3,skills:[]}}}],...patch};
 const calls=[];
 const d={get side(){return v.side},get activation(){return v.activation},get scorer(){return v.scorer},get closed(){return v.closed},get turnover(){return v.turnover},get bonusActive(){return v.bonus},pending:null,tacticalView:()=>v,player:id=>v.players.find(p=>p.id===id),occupant:at=>v.players.find(p=>p.cell===at)?.id??-1,begin(id,action){calls.push('begin');v.activation={id,action}},step(at){calls.push('step');v.players[0].cell=at;v.players[0].spent++},finishAction(){calls.push('finish');v.activation=null},endTurn(){calls.push('end');v.side=1},assertConsistent(){}};
 return {d,v,calls};
}
const move={kind:'move',player:0,path:{player:0,destination:cell(11,7),steps:[{kind:'step',to:cell(11,7)}],spent:1,success:1,hasBall:true},movementCost:1,movementSuccess:1,destination:null,searchTruncated:false,terminalCost:0,resource:null,outcomes:[]};
test('movement dispatch and stale path rejected before begin',()=>{
 const {d,calls}=fixture();
 assert.equal(executeMacro(d,{...move,path:{...move.path,spent:2}}).reason,'invalidated');assert.deepEqual(calls,[]);
 assert.deepEqual(executeMacro(d,move),{reason:'completed',steps:1});assert.deepEqual(calls,['begin','step','finish']);
});
test('blocked context and resolved turnover end turn',()=>{
 const a=fixture({blocked:true});assert.equal(executeMacro(a.d,move).reason,'blocked');assert.deepEqual(a.calls,[]);
 const b=fixture({turnover:true});assert.equal(executeMacro(b.d,{kind:'end-turn',reason:'turnover'}).reason,'phase-change');assert.deepEqual(b.calls,['end']);
});
test('consumed resource rejected before begin',()=>{
 const {d,calls}=fixture({used:['blitz']});
 assert.equal(executeMacro(d,{...move,kind:'blitz',resource:'blitz',terminalCost:1,target:1}).reason,'invalidated');assert.deepEqual(calls,[]);
});
