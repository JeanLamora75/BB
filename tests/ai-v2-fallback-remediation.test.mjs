import test from 'node:test';
import assert from 'node:assert/strict';
import {fallbackPressureRelief} from '../dist/ai/v2/experimental-fallback.js';
test('safe lateral escape and bounded retreat have positive value',()=>{
 assert.ok(fallbackPressureRelief(1,0,2,0,2)>0);
 assert.ok(fallbackPressureRelief(.9,-2,2,1,1)>0);
});
test('unsafe escape, excessive retreat and unchanged pressure have no relief value',()=>{
 assert.equal(fallbackPressureRelief(.89,0,2,0,2),0);
 assert.equal(fallbackPressureRelief(1,-3,2,0,2),0);
 assert.equal(fallbackPressureRelief(1,0,2,2,2),0);
});

import {rankFallbackActions} from '../dist/ai/v2/experimental-fallback.js';
import {ComputationBudget,COMPUTATION_KINDS} from '../dist/ai/v2/computation-budget.js';
const ledger=()=>new ComputationBudget(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,20])));
const view={side:0,attackX:25,ball:{kind:'held',player:1},players:[{id:1,side:0,cell:100},{id:2,side:0,cell:101}]};
const move=(player,hasBall,progress,extra={})=>({kind:'move',player,path:{player,destination:110,success:1,hasBall},outcomes:[],destination:{candidate:{progress,enemyZones:0},...extra}});
test('blocked carrier can prefer lateral relief over ending turn',()=>{
 const b=ledger(),escape=move(1,true,0,{carrier:{originZones:2,destinationZones:0,nearbyProtectors:[2]}});
 assert.equal(rankFallbackActions(view,b,{},[{kind:'end-turn',reason:'choice'},escape]),escape);
 b.close();
});
test('support improving a block is considered even without carrier progress',()=>{
 const b=ledger(),support=move(2,false,0,{support:{blockChanges:[{before:1,after:2}],protectionGain:0,roles:[]}});
 assert.equal(rankFallbackActions(view,b,{},[support]),support);
 b.close();
});
test('no useful supplied action does not force a movement or end turn',()=>{
 const b=ledger(),hold=move(1,true,0);
 assert.equal(rankFallbackActions(view,b,{},[hold,{kind:'end-turn',reason:'choice'}]),null);
 b.close();
});
