import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {observeStagnation,stagnationLevel} from '../dist/ai/v2/stagnation.js';
const view=(turn,x,y=7,half=1,attackX=25)=>({side:0,attackX,bonus:false,ball:{kind:'held',player:0},players:[{id:0,side:0,cell:cell(x,y)}],match:{half,turns:[turn,turn-1],score:[0,0]}});
test('stagnation counts consecutive turns without forward progress',()=>{
 let m=observeStagnation(null,view(1,10));
 for(const [turn,x,y,level] of [[2,10,8,'warning'],[3,9,8,'persistent'],[4,9,8,'critical'],[5,11,8,'normal']]){
  m=observeStagnation(m,view(turn,x,y));
  assert.equal(stagnationLevel(m),level);
 }
 assert.equal(observeStagnation(m,view(5,12)),m);
 assert.equal(observeStagnation(m,{...view(6,11),ball:{kind:'loose',cell:cell(11,7)}}),null);
 assert.equal(observeStagnation(m,view(1,11,7,2)).stalledTurns,0);
 assert.equal(observeStagnation(m,{...view(6,11),bonus:true}),m);
});
test('stagnation uses attack direction',()=>{
 const m=observeStagnation(null,view(1,15,7,1,0));
 assert.equal(observeStagnation(m,view(2,14,7,1,0)).stalledTurns,0);
 assert.equal(observeStagnation(m,view(2,16,7,1,0)).stalledTurns,1);
});
