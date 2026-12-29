import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceReactivePolicy as policy} from '../dist/ai/v3/reactive.js';
import {SKILLS} from '../dist/index.js';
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
