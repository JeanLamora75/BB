import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import type {MatchState,Player} from "./state.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {projectOrdinaryCombatCandidates} from "./drefsante-combat-projection.js";
import type {MacroProjectionOptions} from "./lugl-macro-projection.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,{...a,id:"b",side:1,position:{x:6,y:7}}],ball:{kind:"loose",position:{x:15,y:7}}};
const facts=()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false});
const options:MacroProjectionOptions={facts,rushFacts:facts(),surf:true,follow:()=>true};
test("R5 bridge projects legal ordinary blocks and honours decision reservations",()=>{
 const t=beginTurn(m),before=JSON.stringify(t),e=new DrefsanteDecisionExclusions();
 const rows=projectOrdinaryCombatCandidates(t,e,options);
 assert.ok(rows.some(r=>r.candidate.action.kind==="block"));
 for(const r of rows){
  assert.ok(Math.abs(r.projection.outcomes.reduce((sum,o)=>sum+o.probability,0)-1)<1e-8);
  assert.ok(r.projection.outcomes.every(o=>o.state.turn.activation===null));
 }
 e.addException(a,"reserved");
 assert.deepEqual(projectOrdinaryCombatCandidates(t,e,options),[]);
 e.addExceptionButNotForBlock(a,"block allowed");
 assert.ok(projectOrdinaryCombatCandidates(t,e,options).some(r=>r.candidate.action.kind==="block"));
 assert.equal(JSON.stringify(t),before);
});
