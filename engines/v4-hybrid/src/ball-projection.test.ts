import {test} from "node:test";
import {strict as assert} from "node:assert";
import {projectBallArrival,resolveBallArrival} from "./ball-resolution.js";
import type {MatchState,Player} from "./state.js";
const empty:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players:[],ball:{kind:"offPitch"}};
const at={x:12,y:7};
const player:Player={id:"p",side:0,position:at,posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-12);
function mass(r:ReturnType<typeof projectBallArrival>){
 near(r.branches.reduce((a,b)=>a+b.probability,0)+r.unresolvedProbability,1);
}
test("empty interior bounce has eight equiprobable destinations",()=>{
 const r=projectBallArrival(empty,at,false,"bounce");
 mass(r);assert.equal(r.unresolvedProbability,0);assert.equal(r.branches.length,8);
 for(const b of r.branches){near(b.probability,1/8);assert.equal(b.ball.kind,"loose");}
});
test("catch projection respects rain, zones, Catch and posture",()=>{
 const enemy:Player={...player,id:"e",side:1,position:{x:13,y:7}};
 for(const rain of [false,true])for(const skill of [false,true])for(const marked of [false,true]){
  const p={...player,skills:skill?["Catch"]:[]};
  const r=projectBallArrival({...empty,players:marked?[p,enemy]:[p]},at,rain);
  mass(r);
  if(!marked){
   const chance=rain?2/6:3/6;
   near(r.branches.find(b=>b.ball.kind==="carried")!.probability,skill?1-(1-chance)**2:chance);
  }
 }
 const prone=projectBallArrival({...empty,players:[{...player,posture:"prone"}]},at);
 mass(prone);assert.ok(prone.branches.every(b=>b.ball.kind==="loose"));
});
test("edge and corner throw-ins conserve mass and include sampled outcomes",()=>{
 for(const from of [{x:0,y:0},{x:0,y:7},{x:12,y:0}]){
  for(const kind of ["bounce","throwIn"] as const){
   const r=projectBallArrival(empty,from,false,kind);mass(r);
   for(let seed=1;seed<=64;seed++){
    const actual=resolveBallArrival(empty,from,seed,false,kind);
    assert.ok(r.branches.some(b=>JSON.stringify(b.ball)===JSON.stringify(actual.ball)));
   }
  }
 }
});
test("invalid origins are rejected by both ball resolvers",()=>{
 assert.throws(()=>projectBallArrival(empty,{x:-1,y:0}),/outside pitch/);
 assert.throws(()=>projectBallArrival(empty,at,false,"throwIn"),/not on edge/);
 assert.throws(()=>resolveBallArrival(empty,at,1,false,"throwIn"),/not on edge/);
});
