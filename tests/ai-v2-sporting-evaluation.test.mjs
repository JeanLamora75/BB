import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {evaluateSportingState} from '../dist/ai/v2/sporting-evaluation.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing',activated:false,spent:0,player:{profile:{ma:6,st:3,ag:3,skills:[]}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,0,20,7),unit(16,1,10,7)],match:{half:1,turnsPerHalf:8,turns:[5,5],score:[1,0]},blocked:false,closed:false,landing:false,scorer:null,turnover:false,bonus:false,activation:null,used:[],teamRerollAvailable:true,weather:'nice'});
const evaluate=(v,reference=0,extra={})=>evaluateSportingState(v,null,{reference,...extra});
test('fixed reference antisymmetry and nonmutation',()=>{
 const v=view(),before=JSON.stringify(v),a=evaluate(v),b=evaluate(v,1);
 assert.equal(a.value,-b.value);assert.equal(a.calibrated,false);
 assert.equal(JSON.stringify(v),before);
});
test('carrier horizon and time matter without activation bonus',()=>{
 const v=view(),near=evaluate(v);
 v.players[0].cell=cell(5,7);
 assert.ok(evaluate(v).future<near.future);
 v.match.turns=[8,8];assert.equal(evaluate(v).future,0);
});
test('terminal drive score is not counted twice',()=>{
 const v=view();v.scorer=0;v.closed=true;
 assert.equal(evaluate(v).value,null);
 assert.equal(evaluate(v,0,{scoreIncludesDriveTouchdown:false}).value,2);
 assert.equal(evaluate(v,0,{scoreIncludesDriveTouchdown:true}).value,1);
 assert.equal(evaluate(v,0,{scoreIncludesDriveTouchdown:true}).future,0);
});
test('missing scoreboard is not a draw',()=>{
 const v=view();delete v.match;assert.equal(evaluate(v).value,null);
});
