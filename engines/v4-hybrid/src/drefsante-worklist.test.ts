import {test} from "node:test";
import {strict as assert} from "node:assert";
import {beginNativeWorklistPass} from "./drefsante-worklist.js";
import type {Position} from "./state.js";
const index=(p:Position)=>p.y*26+p.x;
const origin={x:4,y:4},a={x:5,y:4},b={x:7,y:4},c={x:6,y:6};
const free=()=>false;
test("new neighbours are deduplicated and deferred to the next pass",()=>{
 const input=[a,b];
 const pass=beginNativeWorklistPass(input,index);
 pass.addNeighbours([c,a,c]);
 assert.deepEqual(pass.current,[a,b]);
 assert.deepEqual(input,[a,b]);
 assert.deepEqual(pass.finish(new Set(),origin,free).destinations,[a,c,b]);
});
test("dynamic exclusions remove existing and newly added destinations",()=>{
 const pass=beginNativeWorklistPass([a,b],index);
 pass.addNeighbours([c]);
 assert.deepEqual(pass.finish(new Set([index(a),index(c)]),origin,free).destinations,[b]);
});
test("continuation is explicit and resets for every pass",()=>{
 const pass=beginNativeWorklistPass([a],index);
 pass.addNeighbours([b]);
 assert.equal(pass.finish(new Set(),origin,free).continuePasses,false);
 pass.markChanged();
 const next=pass.finish(new Set(),origin,free);
 assert.equal(next.continuePasses,true);
 assert.equal(beginNativeWorklistPass(next.destinations,index).finish(new Set(),origin,free).continuePasses,false);
});
test("worklist uses obstacle-adjusted distance and stable HashSet ties",()=>{
 const pass=beginNativeWorklistPass([b,c,a],index);
 // HashSet bucket order breaks the equal-distance tie (IDs 162 and 111).
 assert.deepEqual(pass.finish(new Set(),origin,p=>p.x===5&&p.y===5).destinations,[a,c,b]);
});
