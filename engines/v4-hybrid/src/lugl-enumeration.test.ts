import {test} from "node:test";
import assert from "node:assert/strict";
import {enumerateLugl} from "./lugl-enumeration.js";
test("native depth-first order and f32 probabilities",()=>{
 const r=enumerateLugl(draw=>[draw([0.25,0.75]),draw([0.5,0.5])]);
 assert.deepEqual(r.outcomes.map(o=>o.state),[[0,0],[0,1],[1,0],[1,1]]);
 assert.deepEqual(r.outcomes.map(o=>o.probability),[0.125,0.125,0.375,0.375]);
 assert.equal(r.rawMass,1);
});
test("collapse preserves prefix mass and last tie",()=>{
 const r=enumerateLugl(draw=>{const a=draw([0.125,0.875]);return a===0?[a,draw([0.5,0.5])]:[a];},0.1);
 assert.deepEqual(r.outcomes.map(o=>o.state),[[0,1],[1]]);
 assert.equal(r.outcomes[0]!.rawProbability,0.125);
});
test("omit inadmissible sibling then normalize",()=>{
 const r=enumerateLugl(draw=>draw([0.0625,0.9375]),0.1);
 assert.equal(r.rawMass,0.9375);
 assert.equal(r.outcomes[0]!.probability,1);
});
test("native cap keeps first outcomes and reports truncation",()=>{
 const r=enumerateLugl(draw=>[draw([0.5,0.5]),draw([0.5,0.5])],0,2);
 assert.equal(r.capped,true);
 assert.equal(r.rawMass,0.5);
 assert.deepEqual(r.outcomes.map(o=>o.state),[[0,0],[0,1]]);
 assert.deepEqual(r.outcomes.map(o=>o.probability),[0.5,0.5]);
});
