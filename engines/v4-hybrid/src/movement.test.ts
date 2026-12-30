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
test("native macro passes over intermediate loose ball without a pickup",()=>{
 const t=beginActivation(beginTurn({...s,rerolls:[0,2],ball:{kind:"loose",position:dest}}),"a","move");
 const r=projectLuglPath(t,[{destination:dest},{destination:{x:7,y:7}}],resources,options,0,4096);
 assert.equal(r.capped,false);
 assert.equal(r.outcomes.length,1);
 const o=r.outcomes[0]!;
 assert.equal(o.state.completed,2);
 assert.equal(o.state.last?.boundary.kind,"continue");
 assert.deepEqual(o.state.turn.match.ball,{kind:"loose",position:dest});
 const pos=o.state.turn.match.players[0]!.position!;
 const ball=o.state.turn.match.ball;
 assert.equal(ball.kind,"loose");
 if(ball.kind!=="loose")throw new Error("expected loose ball");
 const key=[pos.y*26+pos.x,"loose:"+(ball.position.y*26+ball.position.x),false].join(";");
 console.log("MOVETHROUGH|"+key+"|"+o.probability.toFixed(12));
});
test("native macro rush failure on loose ball does not bounce it",()=>{
 const finish={x:7,y:7};
 const t=beginActivation(beginTurn({...s,players:[{...p,ma:1}],rerolls:[0,2],ball:{kind:"loose",position:finish}}),"a","move");
 const r=projectLuglPath(t,[{destination:dest},{destination:finish}],resources,options,0,4096);
 assert.equal(r.capped,false);
 const masses=new Map<string,number>();
 for(const o of r.outcomes){
  const m=o.state.turn.match,q=m.players[0]!,b=m.ball;
  if(o.state.last?.failure==="rush")assert.deepEqual(b,{kind:"loose",position:finish});
  const ball=b.kind==="carried"?"attacker":b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
  const status=q.availability??q.posture;
  const pos=q.position?(q.position.y*26+q.position.x).toString():"-";
  const k=[status+":"+pos,ball,o.state.last?.boundary.kind==="turnEnd"].join(";");
  masses.set(k,(masses.get(k)??0)+o.probability);
 }
 for(const [k,p] of masses)console.log("MOVEFALL|"+k+"|"+p.toFixed(12));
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

test("R4.5 movement rush and pickup projection cost",()=>{
 const finish={x:7,y:7};
 const t=beginActivation(beginTurn({...s,players:[{...p,ma:1}],rerolls:[0,2],ball:{kind:"loose",position:finish}}),"a","move");
 const run=(epsilon:number,cap:number)=>projectLuglPath(t,[{destination:dest},{destination:finish}],resources,options,epsilon,cap);
 const aggregate=(r:ReturnType<typeof run>)=>{
  const masses=new Map<string,number>();
  for(const o of r.outcomes){
   const m=o.state.turn.match;
   const k=JSON.stringify([m.players.map(q=>[q.position,q.posture,q.availability]),m.ball,m.rerolls,o.state.last?.boundary.kind]);
   masses.set(k,(masses.get(k)??0)+o.probability);
  }
  return masses;
 };
 const reference=run(0.000001,65536);
 assert.equal(reference.capped,false);
 const baseline=aggregate(reference);
 for(const [epsilon,cap] of [[0.01,512],[0.0001,4096],[0.000001,65536]] as const){
  let r=run(epsilon,cap);
  const times:number[]=[],heapDeltas:number[]=[];
  for(let i=0;i<5;i++){
   const heap=process.memoryUsage().heapUsed,start=performance.now();
   r=run(epsilon,cap);
   times.push(performance.now()-start);
   heapDeltas.push(process.memoryUsage().heapUsed-heap);
  }
  const masses=aggregate(r),keys=new Set([...baseline.keys(),...masses.keys()]);
  const tv=[...keys].reduce((n,k)=>n+Math.abs((baseline.get(k)??0)-(masses.get(k)??0)),0)/2;
  assert.ok(Number.isFinite(tv)&&tv>=0&&tv<=1+1e-9);
  assert.ok(Math.abs(r.outcomes.reduce((n,o)=>n+o.probability,0)-1)<1e-9);
  times.sort((a,b)=>a-b);
  console.log("R45 "+JSON.stringify({label:"rush-pickup",node:process.version,platform:process.platform,arch:process.arch,epsilon,cap,leaves:r.outcomes.length,referenceLeaves:reference.outcomes.length,capped:r.capped,rawMass:r.rawMass,referenceRawMass:reference.rawMass,tv,medianMs:times[2],minMs:times[0],maxMs:times[4],heapDeltas}));
 }
});
