import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {chooseTransfer} from '../dist/ai/v2/transfer.js';
const unit=(id,x)=>({id,side:0,cell:cell(x,7),status:'standing',activated:false,player:{profile:{ag:4,ma:6,skills:[]}}});
const view=()=>({side:0,attackX:25,ball:{kind:'held',player:0},players:[unit(0,10),unit(1,11)],used:[],weather:'nice',bonus:false,blocked:false,turnover:false,activation:null});
test('V2 chooses forward handoff to unmarked receiver',()=>assert.equal(chooseTransfer(view(),new SearchBudget(10))?.kind,'handoff'));
test('V2 does not transfer when direct movement is better',()=>assert.equal(chooseTransfer(view(),new SearchBudget(10),{destination:cell(15,7),success:1}),null));
test('V2 respects consumed transfer actions',()=>assert.equal(chooseTransfer({...view(),used:['pass','handoff']},new SearchBudget(10)),null));

import {chooseReceiverPreparation} from '../dist/ai/v2/transfer.js';
test('V2 prepares a receiver from behind the carrier for a forward transfer',()=>{
 const v=view();v.players[1]=unit(1,9);
 assert.equal(chooseTransfer(v,new SearchBudget(10)),null);
 const budget=new SearchBudget(1000),p=chooseReceiverPreparation(v,budget);
 assert.ok(p);assert.equal(p.path.player,1);assert.equal(p.path.success,1);assert.equal(p.transfer.target,1);assert.ok(p.transfer.advance>0);assert.ok(budget.used<=1000);
});
test('V2 receiver preparation respects consumed actions and zero budget',()=>{
 assert.equal(chooseReceiverPreparation({...view(),used:['pass','handoff']},new SearchBudget(1000)),null);
 assert.equal(chooseReceiverPreparation(view(),new SearchBudget(0)),null);
});

test('V2 revalidates prepared receiver without bypassing transfer constraints',()=>{
 const v=view();
 assert.equal(chooseTransfer(v,new SearchBudget(10),undefined,1)?.target,1);
 assert.equal(chooseTransfer(v,new SearchBudget(10),undefined,99),null);
 assert.equal(chooseTransfer(v,new SearchBudget(10),{destination:cell(15,7),success:1},1),null);
 assert.equal(chooseTransfer({...v,used:['pass','handoff']},new SearchBudget(10),undefined,1),null);
 assert.equal(chooseTransfer(v,new SearchBudget(0),undefined,1),null);
});
