import test from 'node:test';
import assert from 'node:assert/strict';
import {coordinateDefense} from '../dist/ai/v2/defensive-coordination.js';
test('blocked phase produces no collective plans',()=>{
 const r=coordinateDefense({blocked:true},[],[]);
 assert.equal(r.candidates.length,0);
 assert.equal(r.diagnostics.checks,0);
});
test('invalid pair budget rejected',()=>assert.throws(()=>coordinateDefense({},[],[],{pairs:-1,plans:64}),RangeError));
