import test from 'node:test';
import assert from 'node:assert/strict';
import {retryPolicyV2} from '../dist/ai/v2/rerolls.js';
const c={failed:true,skill:false,team:true,stock:1,remaining:4,trailing:false,leading:false,chance:2/3,intention:'SCORE',ballAction:true,unactivated:0,check:'dodge'};
test('V2 prioritizes legal skill retries',()=>assert.equal(retryPolicyV2({...c,skill:true}),'skill'));
test('V2 prioritizes scoring over optional support',()=>{
 assert.equal(retryPolicyV2(c),'team');
 assert.equal(retryPolicyV2({...c,intention:'PROTECT_BALL',ballAction:false}),'decline');
});
test('V2 respects forbidden and unavailable team retries',()=>{
 assert.equal(retryPolicyV2({...c,team:false}),'decline');
 assert.equal(retryPolicyV2({...c,check:'interception'}),'decline');
 assert.equal(retryPolicyV2({...c,stock:0}),'decline');
});
