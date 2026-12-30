import {test} from "node:test";
import assert from "node:assert/strict";
import {enumerateLugl} from "./lugl-enumeration.js";
import {replayLuglInjury} from "./lugl-injury-replay.js";
import {projectInjury} from "./injury.js";
test("native categorical injury replay matches exhaustive mass without pruning",()=>{
 for(let av=3;av<=10;av++)for(const ts of [false,true])for(const mb of [false,true]){
  const r=enumerateLugl(draw=>replayLuglInjury(av,ts,mb,draw),0);
  for(const b of projectInjury(av,ts,mb)){
   const mass=r.outcomes.filter(o=>o.state===b.outcome).reduce((s,o)=>s+o.probability,0);
   assert.ok(Math.abs(mass-b.probability)<1e-6);
  }
 }
});
