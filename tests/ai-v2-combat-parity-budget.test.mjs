import test from 'node:test';
import assert from 'node:assert/strict';
import {combatProjectionQualified} from '../dist/ai/v2/match-projection.js';
const cap={paths:16,checks:32,candidates:16};
test('identical combat allowances qualify',()=>{
 assert.equal(combatProjectionQualified('blitz',cap,cap),true);
 assert.equal(combatProjectionQualified('block',cap,{...cap,paths:0}),true);
});
test('underfunded combat projections do not qualify',()=>{
 assert.equal(combatProjectionQualified('blitz',cap,{...cap,paths:15}),false);
 assert.equal(combatProjectionQualified('block',cap,{...cap,checks:31}),false);
 assert.equal(combatProjectionQualified('block',cap,{...cap,candidates:15}),false);
 assert.equal(combatProjectionQualified('blitz',{paths:0,checks:0,candidates:0},{paths:0,checks:0,candidates:0}),false);
});
test('ordinary moves and legacy projections retain existing qualification',()=>{
 assert.equal(combatProjectionQualified('move',cap,{paths:0,checks:0,candidates:0}),true);
 assert.equal(combatProjectionQualified('block',undefined,{paths:0,checks:0,candidates:0}),true);
});

import {combatReplayAllowance} from '../dist/ai/v2/experimental-controller.js';
import {weightedInterval} from '../dist/ai/v2/anticipation-evaluation.js';
test('common cap fits intact projection reserve after real execution reservation',()=>{
 for(const budget of [0,1,8,9,64,512,4096,100000]){
  for(const replays of [1,2,8,64]){
   const cap=combatReplayAllowance({remaining:()=>budget},replays);
   for(const kind of ['paths','checks','candidates']){
    assert.ok(cap[kind]*replays<=Math.floor((budget-cap[kind])/8));
   }
  }
 }
});
test('fully omitted projection retains complete uncertainty',()=>{
 const bounds={lower:-1,upper:1};
 assert.deepEqual(weightedInterval([],bounds),bounds);
});
