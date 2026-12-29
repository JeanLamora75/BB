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

function blockFixture(faces,chooser=0,edge=false){
 const players=[{id:0,side:0,cell:cell(edge?24:12,7),status:'standing',player:{profile:{skills:[],ma:6}}},{id:16,side:1,cell:cell(edge?25:13,7),status:'standing',player:{profile:{skills:[],ma:6}}}];
 const d={activation:{id:0},blockPending:{target:16,faces,plan:{chooser},retried:false},retries:0,resolved:null,
 tacticalView:()=>({side:0,players,ball:{kind:'loose',cell:cell(5,5)},teamRerollAvailable:true}),
 rerollBlock(){this.retries++;this.blockPending={...this.blockPending,faces:[4],retried:true};},
 resolveBlock(...args){this.resolved=args;}};
 return d;
}
test('V3 rerolls forced turnover and resolves the new dice',()=>{
 const d=blockFixture([0]);policy.block(d);
 assert.equal(d.retries,1);assert.equal(d.resolved[1],0);assert.equal(d.resolved[2].length,1);
});
test('V3 preserves reroll on safe push',()=>{
 const d=blockFixture([0,2]);policy.block(d);
 assert.equal(d.retries,0);assert.equal(d.resolved[1],1);
});
test('V3 respects opposing dice chooser',()=>{
 const d=blockFixture([4,0],1);d.blockPending.retried=true;policy.block(d);
 assert.equal(d.retries,0);assert.deepEqual(d.resolved,[1,1,[],false]);
});
test('V3 chooses a legal crowd push without unnecessary pursuit',()=>{
 const d=blockFixture([2],0,true);policy.block(d);
 assert.equal(d.retries,0);assert.deepEqual(d.resolved,[0,0,[0],false]);
});
