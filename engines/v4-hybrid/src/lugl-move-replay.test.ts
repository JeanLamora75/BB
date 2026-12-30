import {test} from "node:test";
import assert from "node:assert/strict";
import {enumerateLugl} from "./lugl-enumeration.js";
import {replayMoveChecks,projectMoveChecks} from "./move-resolution.js";
import type {MoveCheck} from "./move-checks.js";
test("unpruned replay matches exhaustive ordinary check resource masses",()=>{
 const checks:MoveCheck[]=[{kind:"dodge",check:{target:3,modifier:0}},{kind:"rush",check:{target:2,modifier:0}}];
 const initial={dodge:true,sureFeet:false,sureHands:false,teamRerolls:1,teamRerollUsed:false};
 const exact=projectMoveChecks(checks,initial,()=>true);
 const replay=enumerateLugl(draw=>replayMoveChecks(checks,initial,()=>true,draw),0);
 for(const b of exact){
  const mass=replay.outcomes.filter(o=>JSON.stringify(o.state.state)===JSON.stringify(b.state)&&o.state.failure===b.failure).reduce((s,o)=>s+o.probability,0);
  assert.ok(Math.abs(mass-b.probability)<1e-6);
 }
 assert.equal(replay.capped,false);
});
