import {test} from "node:test";
import assert from "node:assert/strict";
import {luglPassDistribution} from "./lugl-transfer-replay.js";
test("native pass categories cover all faces and retain natural six",()=>{
 for(let pa=2;pa<=6;pa++)for(let band=0;band<=3;band++)for(let tz=0;tz<=8;tz++){
  const p=luglPassDistribution(pa,band,tz);
  assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-6);
  assert.ok(p[0]!>=Math.fround(1/6)&&p[2]!>=Math.fround(1/6));
 }
});
test("native short pass category order and modified fumble",()=>{
 const p=luglPassDistribution(3,0,0);
 assert.ok(Math.abs(p[0]!-1/6)<1e-6);
 assert.ok(Math.abs(p[1]!-1/6)<1e-6);
 assert.ok(Math.abs(p[2]!-4/6)<1e-6);
 const q=luglPassDistribution(3,2,1);
 assert.ok(Math.abs(q[0]!-3/6)<1e-6);
});

import {projectLuglHandoff} from "./lugl-transfer-replay.js";
import {beginTurn,beginActivation} from "./activation.js";
import type {MatchState,Player} from "./state.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,2],players:[a,{...a,id:"b",position:{x:6,y:7}}],ball:{kind:"carried",playerId:"a"}};
test("native unmarked handoff terminal distribution",()=>{
 const r=projectLuglHandoff(beginActivation(beginTurn(m),"a","handoff"),"b",false,0,4096);
 assert.equal(r.capped,false);
 const received=r.outcomes.filter(o=>o.state.success).reduce((n,o)=>n+o.probability,0);
 assert.ok(Math.abs(received-2/3)<1e-6);
 const masses=new Map<string,number>();
 for(const o of r.outcomes){
  const b=o.state.turn.match.ball;
  const ball=b.kind==="carried"?b.playerId:b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
  const k=[ball,o.state.boundary.kind==="turnEnd"].join(";");
  masses.set(k,(masses.get(k)??0)+o.probability);
 }
 for(const [k,p] of masses)console.log("HAND|"+k+"|"+p.toFixed(12));
});

import {replayLuglPass} from "./lugl-transfer-replay.js";
import {enumerateLugl} from "./lugl-enumeration.js";
test("native quick pass terminal distribution",()=>{
 const t=beginActivation(beginTurn(m),"a","pass");
 const r=enumerateLugl(draw=>replayLuglPass(t,"b",3,0,draw),0.000001,65536);
 assert.equal(r.capped,false);
 const masses=new Map<string,number>();
 for(const o of r.outcomes){
  const b=o.state.turn.match.ball;
  const ball=b.kind==="carried"?b.playerId:b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
  const k=[ball,o.state.boundary.kind==="turnEnd"].join(";");
  masses.set(k,(masses.get(k)??0)+o.probability);
 }
 for(const [k,p] of masses)console.log("PASS|"+k+"|"+p.toFixed(12));
});

test("native pass with interception candidate",()=>{
 const match:MatchState={...m,players:[a,{...a,id:"b",position:{x:9,y:7}},{...a,id:"i",side:1,position:{x:7,y:7}}]};
 const t=beginActivation(beginTurn(match),"a","pass");
 // Four horizontal squares are native short range (zero-based band 1).
 const r=enumerateLugl(draw=>replayLuglPass(t,"b",3,1,draw),0.000001,65536);
 assert.equal(r.capped,false);
 const masses=new Map<string,number>();
 for(const o of r.outcomes){
  const b=o.state.turn.match.ball;
  const ball=b.kind==="carried"?b.playerId:b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
  const k=[ball,o.state.boundary.kind==="turnEnd"].join(";");
  masses.set(k,(masses.get(k)??0)+o.probability);
 }
 for(const [k,p] of masses)console.log("INTERCEPT|"+k+"|"+p.toFixed(12));
});

for(const [label,x,band,stock,pass,catchSkill] of [
 ["LONG",13,2,0,false,false],["BOMB",16,3,0,false,false],
 ["RETRYTEAM",6,0,2,false,false],["RETRYSKILL",6,0,2,true,true]
] as const){
 test("native pass terminal distribution "+label,()=>{
  const match:MatchState={...m,rerolls:[stock,2],players:[
   {...a,skills:pass?["Pass"]:[]},
   {...a,id:"b",position:{x,y:7},skills:catchSkill?["Catch"]:[]}
  ]};
  const t=beginActivation(beginTurn(match),"a","pass");
  const r=enumerateLugl(draw=>replayLuglPass(t,"b",3,band,draw),0.000001,65536);
  assert.equal(r.capped,false);
  const masses=new Map<string,number>();
  for(const o of r.outcomes){
   const b=o.state.turn.match.ball;
   const ball=b.kind==="carried"?b.playerId:b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
   const k=[ball,o.state.boundary.kind==="turnEnd",o.state.turn.match.rerolls[0]].join(";");
   masses.set(k,(masses.get(k)??0)+o.probability);
  }
  for(const [k,p] of masses)console.log(label+"|"+k+"|"+p.toFixed(12));
 });
}

import {projectLuglMobileHandoff,projectLuglMobilePass} from "./lugl-transfer-replay.js";
for(const [label,kind,receiverX] of [["MOBILEH","handoff",8],["MOBILEP","pass",10]] as const){
 test("native composed rush and "+kind+" with shared retry",()=>{
  const match:MatchState={...m,rerolls:[2,2],players:[{...a,ma:1},{...a,id:"b",position:{x:receiverX,y:7}}]};
  const t=beginActivation(beginTurn(match),"a",kind);
  const path=[{destination:{x:6,y:7}},{destination:{x:7,y:7}}];
  const skills={dodge:false,sureFeet:false,sureHands:false};
  const options={facts:()=>({onBall:true,nextBall:false,context:"ordinary" as const,throwTeamMate:false})};
  const r=kind==="handoff"?projectLuglMobileHandoff(t,path,"b",skills,options,0.000001,65536):
   projectLuglMobilePass(t,path,"b",3,0,skills,options,false,0.000001,65536);
  assert.equal(r.capped,false);
  const masses=new Map<string,number>();
  for(const o of r.outcomes){
   const {turn,approach,transfer}=o.state;
   const q=turn.match.players[0]!,b=turn.match.ball;
   const pos=q.position?(q.position.y*26+q.position.x).toString():"-";
   const ball=b.kind==="carried"?b.playerId:b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
   const boundary=transfer?.boundary??approach.last?.boundary;
   assert.ok(boundary);
   assert.ok(turn.match.rerolls[0]>=1);
   const k=[(q.availability??q.posture)+":"+pos,ball,boundary.kind==="turnEnd",turn.match.rerolls[0]].join(";");
   masses.set(k,(masses.get(k)??0)+o.probability);
  }
  assert.ok(r.outcomes.some(o=>o.state.transfer===null));
  assert.ok(r.outcomes.some(o=>o.state.transfer!==null));
  for(const [k,p] of masses)console.log(label+"|"+k+"|"+p.toFixed(12));
 });
}

for(const [label,x,band,epsilon,cap] of [
 ["PRQ",6,0,0.01,512],["FNQ",6,0,0.0001,4096],
 ["PRL",13,2,0.01,512],["FNL",13,2,0.0001,4096],["CAPQ",6,0,0,3]
] as const){
 test("native ordered pass replay with pruning "+label,()=>{
  const match:MatchState={...m,rerolls:[2,2],players:[a,{...a,id:"b",position:{x,y:7}}]};
  const t=beginActivation(beginTurn(match),"a","pass");
  const r=enumerateLugl(draw=>replayLuglPass(t,"b",3,band,draw),epsilon,cap);
  assert.equal(r.capped,label==="CAPQ");
  assert.ok(label==="CAPQ"?r.outcomes.length===cap:r.outcomes.length<cap);
  for(const [index,o] of r.outcomes.entries()){
   const b=o.state.turn.match.ball;
   const ball=b.kind==="carried"?b.playerId:b.kind==="loose"?"loose:"+(b.position.y*26+b.position.x):b.kind;
   const k=[index,ball,o.state.boundary.kind==="turnEnd",o.state.turn.match.rerolls[0]].join(";");
   console.log(label+"|"+k+"|"+o.probability.toFixed(12));
  }
 });
}

test("R4.5 pass projection cost and terminal bias",()=>{
 for(const [x,band] of [[6,0],[13,2]] as const){
  const match:MatchState={...m,rerolls:[2,2],players:[a,{...a,id:"b",position:{x,y:7}}]};
  const t=beginActivation(beginTurn(match),"a","pass");
  const run=(epsilon:number,cap:number)=>enumerateLugl(draw=>replayLuglPass(t,"b",3,band,draw),epsilon,cap);
  const aggregate=(r:ReturnType<typeof run>)=>{
   const masses=new Map<string,number>();
   for(const o of r.outcomes){
    const b=o.state.turn.match.ball;
    const k=JSON.stringify([b,o.state.boundary.kind,o.state.turn.match.rerolls[0]]);
    masses.set(k,(masses.get(k)??0)+o.probability);
   }
   return masses;
  };
  const reference=run(0.000001,65536);
  assert.equal(reference.capped,false);
  const baseline=aggregate(reference);
  for(const [epsilon,cap] of [[0.01,512],[0.0001,4096],[0.000001,65536]] as const){
   run(epsilon,cap);
   const times:number[]=[];
   const heapDeltas:number[]=[];
   let r=run(epsilon,cap);
   for(let i=0;i<5;i++){
    const heap=process.memoryUsage().heapUsed;
    const start=performance.now();
    r=run(epsilon,cap);
    times.push(performance.now()-start);
    heapDeltas.push(process.memoryUsage().heapUsed-heap);
   }
   const masses=aggregate(r);
   const keys=new Set([...baseline.keys(),...masses.keys()]);
   const tv=[...keys].reduce((sum,k)=>sum+Math.abs((baseline.get(k)??0)-(masses.get(k)??0)),0)/2;
   assert.ok(Number.isFinite(tv)&&tv>=0&&tv<=1+1e-9);
   assert.ok(r.rawMass>0);
   assert.ok(Math.abs(r.outcomes.reduce((s,o)=>s+o.probability,0)-1)<1e-9);
   times.sort((a,b)=>a-b);
   console.log("R45 "+JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,band,epsilon,cap,leaves:r.outcomes.length,referenceLeaves:reference.outcomes.length,capped:r.capped,rawMass:r.rawMass,referenceRawMass:reference.rawMass,tv,medianMs:times[2],minMs:times[0],maxMs:times[4],heapDeltas}));
  }
 }
});
