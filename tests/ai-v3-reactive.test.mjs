import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceReactivePolicy as policy,referencePolicyForMatch} from '../dist/ai/v3/reactive.js';
import {SKILLS,cell} from '../dist/index.js';
const player=(ag,skills=[])=>({side:1,cell:100,player:{profile:{ag,skills}}});
test('V3 interception chooses probability rather than player ID',()=>{
 const players={16:player(2),17:player(5)};
 const d={interceptionOptions:[16,17],player:id=>players[id],zone:()=>0,weather:'nice'};
 assert.equal(policy.interception(d),17);
});
test('V3 interception values Catch and handles empty options',()=>{
 const players={16:player(3),17:player(3,[SKILLS.Catch])};
 const d={interceptionOptions:[16,17],player:id=>players[id],zone:()=>0,weather:'nice'};
 assert.equal(policy.interception(d),17);
 assert.equal(policy.interception({...d,interceptionOptions:[]}),null);
});
test('V3 uses available skill retry before collective retry',()=>{
 const d={pending:{roll:1,required:3},retryOptions:()=>['decline','team','skill']};
 assert.equal(policy.retry(d),'skill');
 assert.equal(policy.retry({...d,pending:{roll:4,required:3}}),'decline');
});

test('V3 uses a bribe only when ejection is pending and stock is available',()=>{
 const d={foulPending:0,bribes:[1,0],player:()=>({side:0})};
 assert.equal(policy.bribe(d),true);
 assert.equal(policy.bribe({...d,bribes:[0,1]}),false);
 assert.equal(policy.bribe({...d,foulPending:null}),false);
});

test('V3 contextual retry preserves scarce stock away from ball',()=>{
 const contextual=referencePolicyForMatch({half:1,turnsPerHalf:8,turns:[2,2],score:[0,0]});
 const d={pending:{player:0,check:'dodge',roll:1,required:3,destination:cell(10,7)},retryOptions:()=>['decline','team'],player:()=>({id:0,side:0}),rerolls:[2,2],tacticalView:()=>({ball:{kind:'loose',cell:cell(20,7)},players:[]})};
 assert.equal(contextual.retry(d),'decline');
 assert.equal(contextual.retry({...d,rerolls:[7,2]}),'team');
 assert.equal(contextual.retry({...d,pending:{...d.pending,check:'pickup'}}),'team');
 assert.equal(contextual.retry({...d,tacticalView:()=>({ball:{kind:'loose',cell:cell(11,7)},players:[]})}),'team');
 assert.equal(contextual.retry({...d,retryOptions:()=>['decline','skill','team']}),'skill');
});
