import {test} from "node:test";
import {strict as assert} from "node:assert";
import {beginTurn,beginActivation} from "./activation.js";
import {projectReachEdges} from "./reach-path-projection.js";
import {executeMoveStep,projectMoveStep} from "./movement.js";
import type {MatchState,Player} from "./state.js";
const p:Player={id:"p",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:["Leap"],used:false};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[p],ball:{kind:"offPitch"}};
const initial={dodge:false,sureFeet:false,sureHands:false};
const options={leap:true,facts:()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false})};
const destination={x:7,y:7};
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10);
test("typed path projects leap followed by ordinary movement",()=>{
 const t=beginActivation(beginTurn(m),p.id,"move");
 const leap={destination,kind:"leap" as const,movementCost:2};
 const move={destination:{x:8,y:7},kind:"move" as const,movementCost:1};
 const resources={...initial,teamRerolls:0,teamRerollUsed:true};
 const r=projectReachEdges(t,[leap,move],resources,{useTeam:()=>false});
 close(r.successProbability,.5);
 assert.deepEqual(r.checks.map(c=>c.kind),["leap"]);
 assert.throws(()=>projectReachEdges(t,[leap,{...leap,destination:{x:9,y:7}}],resources,{useTeam:()=>false}),/illegal leap/);
});
test("physical Leap projection preserves success and failure mass",()=>{
 const t=beginActivation(beginTurn(m),p.id,"move");
 const r=projectMoveStep(t,destination,initial,options);
 close(r.branches.reduce((s,b)=>s+b.probability,0)+r.unresolvedProbability,1);
 close(r.branches.filter(b=>b.failure===null).reduce((s,b)=>s+b.probability,0),.5);
 for(const b of r.branches){
  const actor=b.turn.match.players.find(q=>q.id===p.id)!;
  if(b.failure===null){
   assert.deepEqual(actor.position,destination);
   assert.equal(b.turn.activation!.movementSpent,2);
   assert.equal(b.turn.activation!.leapUsed,true);
  }else{
   assert.notEqual(actor.posture,"standing");
   assert.equal(b.turn.activation,null);
  }
 }
});
test("sampled Leap transitions agree with projected physical support",()=>{
 const t=beginActivation(beginTurn(m),p.id,"move");
 const before=JSON.stringify(t);
 const r=projectMoveStep(t,destination,initial,options);
 for(let seed=1;seed<=32;seed++){
  const sampled=executeMoveStep(t,destination,{...initial,seed},options);
  assert.ok(r.branches.some(b=>b.failure===sampled.rolls.failure&&JSON.stringify(b.turn)===JSON.stringify(sampled.turn)));
 }
 assert.equal(JSON.stringify(t),before);
});

test("Leap onto loose ball requires pickup and preserves probability mass",()=>{
 const match:MatchState={...m,ball:{kind:"loose",position:destination}};
 const t=beginActivation(beginTurn(match),p.id,"move");
 const r=projectMoveStep(t,destination,initial,options);
 close(r.branches.reduce((s,b)=>s+b.probability,0)+r.unresolvedProbability,1);
 close(r.branches.filter(b=>b.failure===null).reduce((s,b)=>s+b.probability,0),1/3);
 for(const b of r.branches.filter(b=>b.failure===null))
  assert.deepEqual(b.turn.match.ball,{kind:"carried",playerId:p.id});
});
test("Leap carrier failure releases ball and success retains possession",()=>{
 const match:MatchState={...m,ball:{kind:"carried",playerId:p.id}};
 const t=beginActivation(beginTurn(match),p.id,"move");
 const r=projectMoveStep(t,destination,initial,options);
 close(r.branches.reduce((s,b)=>s+b.probability,0)+r.unresolvedProbability,1);
 for(const b of r.branches){
  if(b.failure===null)assert.deepEqual(b.turn.match.ball,{kind:"carried",playerId:p.id});
  else assert.ok(b.turn.match.ball.kind!=="carried"||b.turn.match.ball.playerId!==p.id);
 }
});
test("Successful carrier Leap into end zone scores exactly once",()=>{
 const match:MatchState={...m,players:[{...p,position:{x:23,y:7}}],ball:{kind:"carried",playerId:p.id}};
 const t=beginActivation(beginTurn(match),p.id,"move");
 const r=projectMoveStep(t,{x:25,y:7},initial,options);
 close(r.branches.reduce((s,b)=>s+b.probability,0)+r.unresolvedProbability,1);
 close(r.branches.filter(b=>b.failure===null).reduce((s,b)=>s+b.probability,0),.5);
 for(const b of r.branches){
  assert.equal(b.turn.match.score[0],b.failure===null?1:0);
  if(b.failure===null)assert.equal(b.turn.activation,null);
 }
});

test("Leap with two rushes projects sequential failure probabilities",()=>{
 const base=beginActivation(beginTurn(m),p.id,"move");
 const t={...base,activation:{...base.activation!,movementSpent:6}};
 const r=projectMoveStep(t,destination,initial,options);
 const mass=(failure:"rush"|"leap"|null)=>r.branches.filter(b=>b.failure===failure).reduce((s,b)=>s+b.probability,0);
 close(mass("rush"),11/36);
 close(mass("leap"),25/72);
 close(mass(null),25/72);
 close(r.unresolvedProbability,0);
 for(const b of r.branches){
  if(b.failure===null)assert.equal(b.turn.activation!.movementSpent,8);
  else assert.equal(b.turn.activation,null);
 }
});
test("Leap rushes in blizzard use weather-adjusted probabilities",()=>{
 const base=beginActivation(beginTurn(m),p.id,"move");
 const t={...base,activation:{...base.activation!,movementSpent:6}};
 const r=projectMoveStep(t,destination,initial,{...options,blizzard:true});
 close(r.branches.filter(b=>b.failure===null).reduce((s,b)=>s+b.probability,0),2/9);
 close(r.branches.reduce((s,b)=>s+b.probability,0)+r.unresolvedProbability,1);
});
test("Leap rejects insufficient remaining movement",()=>{
 const base=beginActivation(beginTurn(m),p.id,"move");
 const t={...base,activation:{...base.activation!,movementSpent:7}};
 assert.throws(()=>projectMoveStep(t,destination,initial,options),/movement exhausted/);
 assert.throws(()=>executeMoveStep(t,destination,{...initial,seed:1},options),/movement exhausted/);
});
