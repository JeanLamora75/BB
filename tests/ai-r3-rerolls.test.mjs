import test from 'node:test';
import assert from 'node:assert/strict';
import {retryPolicy} from '../dist/ai/rerolls.js';
const base={check:'dodge',roll:1,required:3,skill:false,team:true,possession:false,destinationScores:false,remaining:8,stock:1,unactivated:0,trailing:false,leading:false,actionValue:0};
test('R3-07: skill has priority and successful dice never consume rerolls',()=>{assert.equal(retryPolicy({...base,skill:true}),'skill');assert.equal(retryPolicy({...base,roll:3,skill:true}),'decline');assert.equal(retryPolicy({...base,team:false}),'decline');});
test('R3-07: save scarce early team reroll on peripheral action, spend for possession',()=>{assert.equal(retryPolicy(base),'decline');assert.equal(retryPolicy({...base,check:'pickup',unactivated:5}),'team');assert.equal(retryPolicy({...base,possession:true,destinationScores:true}),'team');});
test('R3-07: remaining turns and legal availability control risk',()=>{assert.equal(retryPolicy({...base,remaining:1}),'team');assert.equal(retryPolicy({...base,remaining:1,stock:0}),'decline');assert.equal(retryPolicy({...base,check:'interception',remaining:1}),'decline');});
