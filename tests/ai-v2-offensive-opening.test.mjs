import test from 'node:test';
import assert from 'node:assert/strict';
import {offensiveOpenings,exploitOpening} from '../dist/ai/v2/offensive-opening.js';
import {SearchBudget} from '../dist/ai/paths.js';
test('blocked phase produces no opening',()=>{
 assert.equal(offensiveOpenings({blocked:true},[],[],[]).intents.length,0);
});
test('negative opening limit is rejected',()=>{
 assert.throws(()=>offensiveOpenings({blocked:true},[],[],[],-1));
});
test('prone defender still occupying lane prevents exploitation',()=>{
 const view={side:0,blocked:false,closed:false,landing:false,scorer:null,activation:null,bonus:false,turnover:false,ball:{kind:'held',player:1},players:[{id:1,side:0,cell:10,status:'standing',activated:false},{id:2,side:1,cell:11,status:'prone'}]};
 const budget=new SearchBudget(100);
 const r=exploitOpening(view,{holder:1,laneCell:11},budget);
 assert.equal(r.available,false);
 assert.equal(budget.used,0);
});
