import { test } from "node:test";
import { strict as assert } from "node:assert";
import { beginTurn, beginActivation } from "./activation.js";
import { prepareMove } from "./move-checks.js";
import { stepWithoutRoll, executeMoveStep, projectMoveStep } from "./movement.js";
import type { MatchState, Player } from "./state.js";
const p: Player = { id: "a", side: 0, position: { x: 5, y: 7 }, posture: "standing",
  ma: 6, st: 3, ag: 3, av: 8, skills: [], used: false };
const s: MatchState = { width: 26, height: 15, half: 1, activeSide: 0,
  turns: [0,0], score: [0,0], rerolls: [2,2], players: [p],
  ball: { kind: "loose", position: { x: 10, y: 7 } } };
test("safe step shares legality and preserves original state", () => {
  const t = beginActivation(beginTurn(s), "a", "move");
  const next = stepWithoutRoll(t, { x: 6, y: 7 });
  assert.equal(next.activation?.movementSpent, 1);
  assert.deepEqual(next.match.players[0]?.position, { x: 6, y: 7 });
  assert.deepEqual(t.match.players[0]?.position, { x: 5, y: 7 });
  assert.throws(() => stepWithoutRoll(t, { x: 7, y: 7 }), /adjacent/);
});
test("native ordinary order: rush, dodge, pickup", () => {
  const enemy: Player = { ...p, id: "b", side: 1, position: { x: 5, y: 8 } };
  const t = beginActivation(beginTurn({ ...s, players: [p, enemy],
    ball: { kind: "loose", position: { x: 6, y: 7 } } }), "a", "move");
  const spent = { ...t, activation: { ...t.activation!, movementSpent: 6 } };
  assert.deepEqual(prepareMove(spent, { x: 6, y: 7 }).map(c => c.kind),
    ["rush", "dodge", "pickup"]);
  assert.throws(() => stepWithoutRoll(spent, { x: 6, y: 7 }), /rush/);
  assert.throws(() => prepareMove({ ...spent, activation: { ...spent.activation, movementSpent: 8 } },
    { x: 6, y: 7 }), /exhausted/);
});

import {rollD6} from "./state.js";
function seedFor(...faces:number[]){
 for(let seed=1;seed<100000;seed++){
  let n=seed;
  if(faces.every(f=>{const r=rollD6(n);n=r.seed;return r.value===f;}))return seed;
 }
 throw new Error("fixture not found");
}
const rolls=(seed:number)=>({seed,dodge:false,sureFeet:false,sureHands:false});
const options={facts:()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false})};
const dest={x:6,y:7};
test("successful pickup moves player and transfers possession",()=>{
 const t=beginActivation(beginTurn({...s,ball:{kind:"loose",position:dest}}),"a","move");
 const r=executeMoveStep(t,dest,rolls(seedFor(6)),options);
 assert.deepEqual(r.turn.match.ball,{kind:"carried",playerId:"a"});
 assert.deepEqual(r.turn.match.players[0]?.position,dest);
 assert.equal(r.turn.activation?.movementSpent,1);
 assert.equal(r.turnover,false);
 assert.equal(t.match.ball.kind,"loose");
});
test("failed pickup causes bounce and turnover without knocking down player",()=>{
 const t=beginActivation(beginTurn({...s,ball:{kind:"loose",position:dest}}),"a","move");
 const r=executeMoveStep(t,dest,rolls(seedFor(1)),options);
 assert.equal(r.turnover,true);
 assert.equal(r.turn.activation,null);
 assert.equal(r.turn.match.players[0]?.posture,"standing");
 assert.ok(r.events.includes("bounce"));
});
test("failed dodge drops carried ball and terminates activation",()=>{
 const enemy:Player={...p,id:"b",side:1,position:{x:5,y:8}};
 const t=beginActivation(beginTurn({...s,players:[p,enemy],ball:{kind:"carried",playerId:"a"}}),"a","move");
 const r=executeMoveStep(t,dest,rolls(seedFor(1)),options);
 assert.equal(r.turnover,true);
 assert.notEqual(r.turn.match.players[0]?.posture,"standing");
 assert.ok(r.events.includes("bounce"));
 assert.equal(r.turn.activation,null);
});
test("safe carrier step into opposing end zone scores",()=>{
 const t=beginActivation(beginTurn({...s,players:[{...p,position:{x:24,y:7}}],ball:{kind:"carried",playerId:"a"}}),"a","move");
 const r=executeMoveStep(t,{x:25,y:7},rolls(1),options);
 assert.equal(r.boundary.kind,"touchdown");
 assert.deepEqual(r.turn.match.score,[1,0]);
 assert.equal(r.turn.activation,null);
 assert.equal(r.rolls.events.length,0);
});
test("rain modifies pickup and failed rush stops later checks",()=>{
 const t=beginActivation(beginTurn({...s,ball:{kind:"loose",position:dest}}),"a","move");
 const dry=executeMoveStep(t,dest,rolls(seedFor(3)),options);
 const wet=executeMoveStep(t,dest,rolls(seedFor(3)),{...options,rain:true});
 assert.equal(dry.turnover,false);
 assert.equal(wet.turnover,true);
 const spent={...t,activation:{...t.activation!,movementSpent:6}};
 const r=executeMoveStep(spent,dest,rolls(seedFor(1)),options);
 assert.deepEqual(r.rolls.events.map(e=>e.kind),["rush"]);
 assert.equal(r.turnover,true);
 assert.ok(r.events.includes("bounce"));
});

const resources={dodge:false,sureFeet:false,sureHands:false};
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-12);
function checkMass(r:ReturnType<typeof projectMoveStep>){
 near(r.branches.reduce((a,b)=>a+b.probability,0)+r.unresolvedProbability,1);
}
test("projected pickup includes success and standing turnover with exact mass",()=>{
 const t=beginActivation(beginTurn({...s,ball:{kind:"loose",position:dest}}),"a","move");
 const before=JSON.stringify(t);
 for(const rain of [false,true]){
  const r=projectMoveStep(t,dest,resources,{...options,rain});checkMass(r);
  near(r.branches.filter(b=>b.failure===null).reduce((a,b)=>a+b.probability,0),rain?3/6:4/6);
  for(const b of r.branches){
   assert.equal(b.turn.match.players[0]?.posture,"standing");
   if(b.failure===null)assert.deepEqual(b.turn.match.ball,{kind:"carried",playerId:"a"});
   else assert.equal(b.turn.activation,null);
  }
 }
 assert.equal(JSON.stringify(t),before);
});
test("projected carrier touchdown is deterministic",()=>{
 const t=beginActivation(beginTurn({...s,players:[{...p,position:{x:24,y:7}}],ball:{kind:"carried",playerId:"a"}}),"a","move");
 const r=projectMoveStep(t,{x:25,y:7},resources,options);checkMass(r);
 assert.equal(r.branches.length,1);assert.equal(r.branches[0]!.boundary.kind,"touchdown");
 assert.deepEqual(r.branches[0]!.turn.match.score,[1,0]);
});
test("projected rush dodge and pickup cover sampled physical states",()=>{
 const enemy:Player={...p,id:"b",side:1,position:{x:5,y:8}};
 for(const ball of [{kind:"carried",playerId:"a"} as const,{kind:"loose",position:dest} as const]){
  const t=beginActivation(beginTurn({...s,players:[p,enemy],ball}),"a","move");
  const spent={...t,activation:{...t.activation!,movementSpent:6}};
  const policy={facts:()=>({...options.facts(),onBall:true})};
  const r=projectMoveStep(spent,dest,resources,policy);checkMass(r);
  for(let seed=1;seed<=256;seed++){
   const actual=executeMoveStep(spent,dest,rolls(seed),policy);
   const {seed:nextSeed,...state}=actual.rolls.state;
   assert.ok(r.branches.some(b=>b.failure===actual.rolls.failure&&b.boundary.kind===actual.boundary.kind&&JSON.stringify(b.turn)===JSON.stringify(actual.turn)&&JSON.stringify(b.state)===JSON.stringify(state)));
  }
 }
});

import {projectLuglMoveStep} from "./movement.js";
test("selective physical pickup preserves exhaustive success mass without pruning",()=>{
 const t=beginActivation(beginTurn({...s,ball:{kind:"loose",position:dest}}),"a","move");
 const before=JSON.stringify(t);
 const exact=projectMoveStep(t,dest,resources,options);
 const replay=projectLuglMoveStep(t,dest,resources,options,0,4096);
 assert.equal(replay.capped,false);
 const success=replay.outcomes.filter(o=>o.state.failure===null).reduce((a,b)=>a+b.probability,0);
 assert.ok(Math.abs(success-exact.branches.filter(b=>b.failure===null).reduce((a,b)=>a+b.probability,0))<1e-6);
 assert.equal(JSON.stringify(t),before);
 assert.ok(replay.outcomes.filter(o=>o.state.failure!==null).every(o=>o.state.turn.activation===null));
});
test("selective safe move is deterministic",()=>{
 const t=beginActivation(beginTurn(s),"a","move");
 const r=projectLuglMoveStep(t,dest,resources,options);
 assert.equal(r.outcomes.length,1);
 assert.equal(r.outcomes[0]!.probability,1);
 assert.deepEqual(r.outcomes[0]!.state.turn,stepWithoutRoll(t,dest));
});

import {projectLuglPath} from "./lugl-path-replay.js";
test("macro path preserves movement allowance and initial state",()=>{
 const t=beginActivation(beginTurn(s),"a","move");
 const before=JSON.stringify(t);
 const r=projectLuglPath(t,[{destination:dest},{destination:{x:7,y:7}}],resources,options);
 assert.equal(r.outcomes.length,1);
 assert.equal(r.outcomes[0]!.state.completed,2);
 assert.equal(r.outcomes[0]!.state.turn.activation?.movementSpent,2);
 assert.equal(JSON.stringify(t),before);
});
test("macro path stops on failed pickup and preserves raw branch mass",()=>{
 const t=beginActivation(beginTurn({...s,ball:{kind:"loose",position:dest}}),"a","move");
 const r=projectLuglPath(t,[{destination:dest},{destination:{x:7,y:7}}],resources,options,0,4096);
 assert.equal(r.capped,false);
 const failed=r.outcomes.filter(o=>o.state.last?.failure==="pickup");
 assert.ok(failed.length>0);
 assert.ok(failed.every(o=>o.state.completed===0&&o.state.turn.activation===null));
 assert.ok(Math.abs(failed.reduce((a,o)=>a+o.probability,0)-1/3)<1e-6);
 assert.ok(r.outcomes.some(o=>o.state.completed===2));
});

test("native differential two-step pickup terminal distribution",()=>{
 const t=beginActivation(beginTurn({...s,rerolls:[0,2],ball:{kind:"loose",position:{x:7,y:7}}}),"a","move");
 const r=projectLuglPath(t,[{destination:dest},{destination:{x:7,y:7}}],resources,options,0,4096);
 assert.equal(r.capped,false);
 const masses=new Map<string,number>();
 for(const o of r.outcomes){
  const m=o.state.turn.match,pos=m.players[0]!.position!,b=m.ball;
  const ball=b.kind==="carried"?"attacker":b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
  const k=[pos.y*26+pos.x,ball,o.state.last?.boundary.kind==="turnEnd"].join(";");
  masses.set(k,(masses.get(k)??0)+o.probability);
 }
 for(const [k,p] of masses)console.log("MOVE|"+k+"|"+p.toFixed(12));
});
