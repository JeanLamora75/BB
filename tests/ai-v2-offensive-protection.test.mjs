import test from 'node:test';
import assert from 'node:assert/strict';
import {offensiveProtection} from '../dist/ai/v2/offensive-protection.js';
test('blocked phase produces no protection plans',()=>{
 const r=offensiveProtection({blocked:true},[]);
 assert.equal(r.intents.length,0);
 assert.equal(r.diagnostics.checks,0);
});
test('invalid protection budgets are rejected',()=>{
 assert.throws(()=>offensiveProtection({blocked:true},[],{checks:-1,plans:1}));
});
test('no possession produces no protection plans',()=>{
 const r=offensiveProtection({side:0,blocked:false,closed:false,landing:false,scorer:null,activation:null,bonus:false,turnover:false,match:{half:1,turns:[1,0]},ball:{kind:'loose',cell:10}},[]);
 assert.equal(r.intents.length,0);
});
