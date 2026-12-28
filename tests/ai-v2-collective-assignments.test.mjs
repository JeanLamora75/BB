import test from 'node:test';
import assert from 'node:assert/strict';
import {rankAssignments,generateCollectiveAssignments} from '../dist/ai/v2/collective-assignments.js';
const entry=(player,at=20)=>({candidate:{player,at,path:{success:1,spent:1,hasBall:false},roles:[]},support:null,receiver:null,defense:null,carrier:null});
const assignment=(actor,role,fit)=>({actor,role,fit,destination:20,entry:entry(actor),evidence:[]});
test('diversity preserves actors and roles before repeated alternatives',()=>{
 const r=rankAssignments([assignment(0,'protector',20),assignment(0,'receiver',19),assignment(1,'receiver',10)],2);
 assert.equal(r.actorsSelected,2);assert.equal(r.rolesSelected,2);assert.equal(r.omitted,1);
});
test('zero limit and invalid limit',()=>{
 assert.equal(rankAssignments([assignment(0,'carrier',1)],0).omitted,1);
 assert.throws(()=>rankAssignments([], -1));
});
test('nominal receiver can be assigned support when geometry warrants it',()=>{
 const players=[0,1].map(id=>({id,side:0,cell:10+id,status:'standing',activated:false,player:{profile:{role:'catcher',ma:8,ag:3,st:2,skills:[]}}}));
 const view={side:0,players,ball:{kind:'held',player:0},used:[],activation:null,blocked:false,closed:false,landing:false,scorer:null,bonus:false,turnover:false};
 const e={...entry(1),support:{blockChanges:[{before:1,after:2}],clearedForwardCell:null,protectionGain:0}};
 assert.equal(generateCollectiveAssignments(view,[e]).assignments[0].role,'block-support');
 assert.equal(generateCollectiveAssignments({...view,turnover:true},[e]).assignments.length,0);
});
