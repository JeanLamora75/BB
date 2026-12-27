import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coefficient,createTacticalContext,tacticalCoefficient,turnoverCoefficient,TACTICAL_PARAMETERS} from '../dist/ai/tactics.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
test('all ten catalog strategies produce immutable contexts',()=>{
 assert.equal(catalog.tactics.length,10);
 for(const tactic of catalog.tactics){
  const context=createTacticalContext(tactic);
  assert.equal(context.strategyId,tactic.strategyId);
  assert.equal(context.preferredFlank,tactic.preferredFlank);
  assert.deepEqual(context.parameters,tactic.parameters);
  assert.ok(Object.isFrozen(context)&&Object.isFrozen(context.parameters));
  assert.notEqual(context.parameters,tactic.parameters);
  for(const key of TACTICAL_PARAMETERS)assert.ok(tacticalCoefficient(context,key)>=.5&&tacticalCoefficient(context,key)<=1.5);
 }
});
test('coefficients are bounded, neutral by default and inverse for turnover',()=>{
 assert.equal(coefficient(0),.5);assert.equal(coefficient(50),1);assert.equal(coefficient(100),1.5);assert.equal(coefficient(null),1);
 for(const key of TACTICAL_PARAMETERS)assert.equal(tacticalCoefficient(undefined,key),1);
 assert.equal(turnoverCoefficient(undefined),1);
 for(const risk of [0,50,100]){
  const t=catalog.tactics[0];
  const context=createTacticalContext({...t,parameters:{...t.parameters,risk}});
  assert.equal(turnoverCoefficient(context),1.5-risk/100);
 }
});
test('invalid preferences are rejected',()=>{
 const t=catalog.tactics[0];
 for(const value of [-1,101,NaN,Infinity,1.5,undefined])assert.throws(()=>coefficient(value));
 assert.throws(()=>createTacticalContext({...t,strategyId:'unknown'}));
 assert.throws(()=>createTacticalContext({...t,preferredFlank:'left'}));
 assert.throws(()=>createTacticalContext({...t,parameters:{...t.parameters,passing:null}}));
 assert.throws(()=>createTacticalContext({...t,parameters:{...t.parameters,risk:null}}));
});
