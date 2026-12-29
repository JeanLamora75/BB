import {test} from "node:test";
import assert from "node:assert/strict";
import {redundantLeapExtension} from "./drefsante-leap-policy.js";
import type {Position} from "./state.js";
const key=(p:Position)=>p.x+":"+p.y;
const grid=(occupied:string[]=[],marked:string[]=[])=>({
 onPitch:(p:Position)=>p.x>=0&&p.x<5&&p.y>=0&&p.y<5,
 occupied:(p:Position)=>occupied.includes(key(p)),
 zones:(p:Position)=>marked.includes(key(p))?1:0
});
const from={x:1,y:1},to={x:3,y:1};
test("safe adjacent or two-step ordinary route makes extension Leap redundant",()=>{
 assert.ok(redundantLeapExtension(from,{x:2,y:1},grid()));
 assert.ok(redundantLeapExtension(from,to,grid(["2:1"])));
});
test("marked endpoints preserve Leap",()=>{
 assert.equal(redundantLeapExtension(from,to,grid([],["1:1"])),false);
 assert.equal(redundantLeapExtension(from,to,grid([],["3:1"])),false);
});
test("blocked or marked common neighbours preserve Leap",()=>{
 assert.equal(redundantLeapExtension(from,to,grid(["2:0","2:1"],["2:2"])),false);
});
test("off-pitch intermediate squares do not make Leap redundant",()=>{
 assert.equal(redundantLeapExtension({x:1,y:0},{x:3,y:0},grid(["2:0","2:1"])),false);
});
