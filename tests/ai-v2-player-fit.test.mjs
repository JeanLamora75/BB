import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,SKILLS} from '../dist/index.js';
import {recoveryPriority,receiverReach} from '../dist/ai/v2/player-fit.js';
const unit=(id,ma,ag,skills=[])=>({id,side:0,cell:cell(10,7),status:'standing',activated:false,player:{profile:{ma,ag,skills}}});
test('V2 prioritizes mobile recovery candidates',()=>{
 const slow=unit(0,3,3),fast=unit(1,8,3),v={side:0,players:[slow,fast]};
 assert.ok(recoveryPriority(v,fast,cell(17,7))<recoveryPriority(v,slow,cell(17,7)));
});
test('V2 values agility and Sure Hands for recovery',()=>{
 const a=unit(0,6,3),b=unit(1,6,4,[SKILLS.SureHands]),v={side:0,players:[a,b]};
 assert.ok(recoveryPriority(v,b,cell(12,7))<recoveryPriority(v,a,cell(12,7)));
});
test('V2 receiver mobility excludes consumed activations',()=>{
 const p=unit(0,8,3),v={attackX:25};
 assert.equal(receiverReach(v,p),8);
 assert.equal(receiverReach(v,{...p,activated:true}),0);
});
