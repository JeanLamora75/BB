import test from 'node:test';
import assert from 'node:assert/strict';
import {defensivePressure} from '../dist/ai/v2/defensive-pressure.js';
test('blocked phase produces no pressure intentions',()=>{
 const r=defensivePressure({blocked:true},[],[]);
 assert.equal(r.intents.length,0);
 assert.equal(r.diagnostics.checks,0);
});
test('invalid pressure budget is rejected',()=>{
 assert.throws(()=>defensivePressure({blocked:true},[],[],{checks:-1,intents:64}));
});
test('loose ball is not an opposing carrier',()=>{
 const r=defensivePressure({blocked:false,closed:false,landing:false,scorer:null,activation:null,bonus:false,turnover:false,ball:{kind:'loose',cell:10}},[],[]);
 assert.equal(r.intents.length,0);
});
