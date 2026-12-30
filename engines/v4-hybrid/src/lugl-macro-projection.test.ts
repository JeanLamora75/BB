import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import {projectLuglMacro,type MacroProjectionOptions} from "./lugl-macro-projection.js";
import {generateLuglCandidates} from "./lugl-actions.js";
import type {MatchState,Player} from "./state.js";
const p:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[p],ball:{kind:"loose",position:{x:15,y:7}}};
const facts=()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false});
const options:MacroProjectionOptions={facts,rushFacts:facts(),surf:true,follow:()=>true};
test("generated ordinary move projects and closes activation without mutating source",()=>{
 const t=beginTurn(s);
 const candidate=generateLuglCandidates(t).find(c=>c.action.kind==="move");
 assert.ok(candidate);
 const r=projectLuglMacro(t,candidate.action,options);
 assert.ok(r.outcomes.length>0);
 for(const o of r.outcomes){assert.equal(o.state.turn.activation,null);assert.equal(o.state.turn.match.players[0]?.used,true);}
 assert.equal(t.match.players[0]?.used,false);
});
test("end turn is a deterministic scheduler boundary",()=>{
 const r=projectLuglMacro(beginTurn(s),{kind:"endTurn"},options);
 assert.equal(r.outcomes.length,1);
 assert.equal(r.outcomes[0]?.state.boundary?.kind,"turnEnd");
});
test("ordinary stand-up followed by safe movement",()=>{
 const t=beginTurn({...s,players:[{...p,posture:"prone"}]});
 const r=projectLuglMacro(t,{kind:"move",playerId:"a",path:[{destination:{x:6,y:7},kind:"move",movementCost:1}]},options);
 assert.equal(r.outcomes.length,1);
 assert.equal(r.outcomes[0]?.state.turn.match.players[0]?.posture,"standing");
 assert.deepEqual(r.outcomes[0]?.state.turn.match.players[0]?.position,{x:6,y:7});
});
test("adjacent handoff projects normalized terminal activations",()=>{
 const t=beginTurn({...s,players:[p,{...p,id:"b",position:{x:6,y:7}}],ball:{kind:"carried",playerId:"a"}});
 const r=projectLuglMacro(t,{kind:"handoff",playerId:"a",targetId:"b",path:[]},options);
 assert.ok(Math.abs(r.outcomes.reduce((sum,o)=>sum+o.probability,0)-1)<1e-10);
 assert.ok(r.outcomes.some(o=>o.state.turn.match.ball.kind==="carried"&&o.state.turn.match.ball.playerId==="b"));
 assert.ok(r.outcomes.every(o=>o.state.turn.activation===null));
});

test("ordinary block projects normalized terminal activations",()=>{
 const t=beginTurn({...s,players:[p,{...p,id:"b",side:1,position:{x:6,y:7}}]});
 const r=projectLuglMacro(t,{kind:"block",playerId:"a",targetId:"b"},options);
 assert.ok(Math.abs(r.outcomes.reduce((sum,o)=>sum+o.probability,0)-1)<1e-10);
 assert.ok(r.outcomes.every(o=>o.state.turn.activation===null));
 assert.ok(r.outcomes.some(o=>o.state.boundary?.kind==="turnEnd"));
});
test("ordinary blitz closes activation after approach and strike",()=>{
 const t=beginTurn({...s,players:[p,{...p,id:"b",side:1,position:{x:7,y:7}}]});
 const r=projectLuglMacro(t,{kind:"blitz",playerId:"a",targetId:"b",path:[{destination:{x:6,y:7},kind:"move",movementCost:1}]},options);
 assert.ok(Math.abs(r.outcomes.reduce((sum,o)=>sum+o.probability,0)-1)<1e-10);
 assert.ok(r.outcomes.every(o=>o.state.turn.activation===null&&!o.state.turn.resources.blitz));
});
test("pass interception precedes pass and transfers possession",()=>{
 const t=beginTurn({...s,players:[p,{...p,id:"b",position:{x:9,y:7}},{...p,id:"i",side:1,position:{x:7,y:7}}],ball:{kind:"carried",playerId:"a"}});
 const r=projectLuglMacro(t,{kind:"pass",playerId:"a",targetId:"b",path:[]},options);
 assert.ok(Math.abs(r.outcomes.reduce((sum,o)=>sum+o.probability,0)-1)<1e-10);
 assert.ok(r.outcomes.some(o=>o.state.turn.match.ball.kind==="carried"&&o.state.turn.match.ball.playerId==="i"&&o.state.boundary?.kind==="turnEnd"));
 assert.ok(r.outcomes.every(o=>o.state.turn.activation===null));
});

test("native low-MA stand-up consumes activation without an extra roll",()=>{
 const t=beginTurn({...s,players:[{...p,ma:2,posture:"prone"}]});
 const r=projectLuglMacro(t,{kind:"move",playerId:"a",path:[]},options);
 assert.equal(r.outcomes.length,1);
 assert.equal(r.outcomes[0]?.state.turn.match.players[0]?.posture,"standing");
 assert.equal(r.outcomes[0]?.state.turn.match.players[0]?.used,true);
});
