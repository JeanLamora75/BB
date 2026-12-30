import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {DrefsanteDecisionExclusions,drefsanteLocalBlockOpportunities,selectDrefsanteBlitzPath} from "./drefsante-action-availability.js";
import type {Player,Side} from "./state.js";
import type {TurnState} from "./activation.js";
import type {ReachNode} from "./reach.js";

const dir=process.env.V4_ORACLE_DIR??"engines/v4-hybrid/tools";
const read=(file:string)=>readFileSync(resolve(dir,file),"utf8").trim().split(/\r?\n/);
const ids=(s:Set<string|null>)=>[...s].map(id=>id??"~").sort().join(",");
test("Drefsante 0.8 native exclusions and local block opportunity oracle",()=>{
 const players:Player[]=[],contexts=new Map<string,DrefsanteDecisionExclusions>(),started=new Set<string>();
 const oracle=read("drefsante-action-native.txt"),actual:string[]=[];
 const player=(id:string)=>{const p=players.find(p=>p.id===id);if(!p)throw Error("unknown actor "+id);return p;};
 const nullable=(id:string)=>id==="~"?null:player(id);
 const identity=(id:string)=>id==="~"?null:id;
 const context=(id:string)=>{const c=contexts.get(id);if(!c)throw Error("unknown context "+id);return c;};
 for(const line of read("drefsante-action-scenarios.txt")){
  if(!line||line.startsWith("#"))continue;
  const f=line.split("|");
  if(f[0]==="P"){
   const [,id,side,x,y,ma,ag,posture,move,skills,checked]=f;
   players.push({id:id!,side:Number(side) as Side,position:Number(x)<0?null:{x:Number(x),y:Number(y)},ma:Number(ma),st:3,ag:Number(ag),av:8,posture:posture as Player["posture"],used:move==="DONE",skills:skills==="-"?[]:skills!.split(",")});
   if(checked==="1"||(move!=="NOT_DONE"&&move!=="BLOCK"))started.add(id!);
  }else if(f[0]==="I")continue;
  else if(f[0]==="X"){
   const [,label,name,op,actor,reason]=f;
   let ret="-";
   if(op==="reset")contexts.set(name!,new DrefsanteDecisionExclusions());
   else if(op==="fork")contexts.set(name!,new DrefsanteDecisionExclusions(context(actor!).getExceptions()));
   else{
    const c=context(name!);
    switch(op){
     case "add":ret=String(c.addException(nullable(actor!),reason!));break;
     case "block":c.addExceptionButNotForBlock(player(actor!),reason!);break;
     case "receive":c.addExceptionButNotForReceive(player(actor!),reason!);break;
     case "merge":c.merge(context(actor!));break;
     case "release":c.release(identity(actor!));break;
     case "rawRemove":c.getExceptions().delete(identity(actor!));break;
     case "addAll":c.addExceptions(actor!.split(",").map(nullable),reason!);break;
     case "blockAll":c.addExceptionsButNotForBlock(actor!.split(",").map(player),reason!);break;
     case "clearBlockSnapshot":c.getExceptionsExceptBlock().clear();break;
     case "clear":c.clear();break;
     case "inspect":break;
     default:throw Error(op);
    }
   }
   const c=context(name!);
   const reasons=[...players.map(p=>p.id),null].flatMap(id=>c.reason(id)===undefined?[]:[(id??"~")+"="+c.reason(id)]).sort().join(",");
   actual.push(["ORACLE","X",label,ret,ids(c.getExceptions()),ids(c.getExceptionsExceptBlock()),ids(c.getExceptionsExceptReceive()),reasons].join("|"));
  }else if(f[0]==="B"){
   const [,label,phase,stab,target,name,side]=f;
   const t:TurnState={match:{width:26,height:15,half:1,activeSide:Number(side) as Side,turns:[1,1],score:[0,0],rerolls:[2,2],players,ball:{kind:"offPitch"}},activation:null,resources:{blitz:true,pass:true,handoff:true,foul:true}};
   const opportunities=drefsanteLocalBlockOpportunities(t,{phase:phase==="play"||phase==="blitzStarting"?phase:"other",stabOnly:stab==="1",exclusions:context(name!),targetIds:target==="*"?undefined:new Set(target==="-"?[]:target!.split(",")),startedPlayerIds:started});
   actual.push(["ORACLE","B",label,[...new Set(opportunities.map(o=>o.playerId))].join(","),opportunities.map(o=>[o.playerId,o.targetId,o.requiresJumpUp].join(">")).join(",")].join("|"));
  }else throw Error("unknown oracle fixture: "+line);
 }
 assert.equal(actual.length,oracle.length);
 for(let i=0;i<oracle.length;i++)assert.equal(actual[i],oracle[i],"native row "+i);
});
test("native blitz path selects the best feasible probability, not shortest, retaining first tie",()=>{
 const origin:ReachNode={position:{x:1,y:1},steps:0,probability:1,previous:null};
 const node=(steps:number,probability:number):ReachNode=>({position:{x:4,y:4},steps,probability,previous:origin});
 const tooLong=node(6,.99),short=node(2,.5),longer=node(4,.9),tie=node(3,.9);
 assert.equal(selectDrefsanteBlitzPath(tooLong,[short,longer,tie],6),longer);
 assert.equal(selectDrefsanteBlitzPath(tooLong,[tooLong],6),undefined);
 assert.equal(selectDrefsanteBlitzPath(undefined,[short],6),undefined);
 assert.equal(selectDrefsanteBlitzPath(short,[longer],6),short);
 assert.equal(selectDrefsanteBlitzPath(node(5,.9),[short,longer,tie],6),longer);
});

import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import {generateHybridCandidates,generateLuglCandidates} from "./lugl-actions.js";
import {luglNativeRush} from "./lugl-native-probability.js";
test("three real hybrid blitz fallback boards match native Drefsante approach sets, paths and probabilities",()=>{
 const native=read("drefsante-blitz-native.txt").map(l=>l.split("|"));
 let players:Player[]=[],checked=0;
 for(const line of read("drefsante-blitz-scenarios.txt")){
  if(!line||line.startsWith("#"))continue;
  const f=line.split("|");
  if(f[0]==="S"){players=[];continue;}
  if(f[0]==="I")continue;
  if(f[0]==="P"){
   const [,id,side,x,y,ma,ag,posture,move,skills]=f;
   players.push({id:id!,side:Number(side) as Side,position:{x:Number(x),y:Number(y)},ma:Number(ma),st:3,ag:Number(ag),av:8,posture:posture as Player["posture"],used:move==="DONE",skills:skills==="-"?[]:skills!.split(",")});
   continue;
  }
  if(f[0]!=="R")throw Error("unexpected fixture: "+line);
  const [,name,actorId,targetId]=f;
  const actor=players.find(p=>p.id===actorId)!,target=players.find(p=>p.id===targetId)!;
  const t:TurnState={match:{width:26,height:15,half:1,activeSide:0,turns:[1,1],score:[0,0],rerolls:[2,2],players,ball:{kind:"offPitch"}},activation:null,resources:{blitz:true,pass:true,handoff:true,foul:true}};
  const cache=new ReachCache(),map=cache.drefsante(t.match,actor.id),limit=actor.ma+(actor.skills.includes("Sprint")?3:2);
  const expected=native.filter(r=>r[1]==="R"&&r[2]===name);
  assert.equal(expected.length,Number(native.find(r=>r[1]==="COUNT"&&r[2]===name)?.[3]));
  const pos=target.position!,actual=new Map<number,ReachNode>();
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const key=(pos.y+dy)*26+pos.x+dx;
   if(pos.x+dx<0||pos.x+dx>=26||pos.y+dy<0||pos.y+dy>=15)continue;
   const selected=selectDrefsanteBlitzPath(map.bestPaths.get(key),map.alternatives.get(key)??[],limit);
   if(selected)actual.set(key,selected);
  }
  assert.equal(actual.size,expected.length,name+" native approach count");
  for(const [, , ,key,cost,prob,leap,path] of expected){
   const n=actual.get(Number(key));assert.ok(n,name+" missing approach "+key);
   assert.equal(n.steps,Number(cost));
   assert.ok(Math.abs(n.probability-Number(prob))<=1e-12,name+" probability "+key);
   const edges=reconstructReachEdges(n);
   const leapEdge=edges.find(e=>e.kind==="leap");
   assert.equal(leapEdge?leapEdge.destination.y*26+leapEdge.destination.x:-1,Number(leap));
   assert.equal([actor.position!.y*26+actor.position!.x,...edges.map(e=>e.destination.y*26+e.destination.x)].join(":"),path);
   checked++;
  }
  const nativeLugl=generateLuglCandidates(t,{},cache);
  assert.ok(!nativeLugl.some(c=>c.action.kind==="blitz"&&c.action.playerId===actorId&&c.action.targetId===targetId),name+" fallback must change feasibility");
  const hybrid=generateHybridCandidates(t,{allows:()=>true,shortBlitzAlternatives:true},{},cache);
  const selected=hybrid.find(c=>c.action.kind==="blitz"&&c.action.playerId===actorId&&c.action.targetId===targetId);
  assert.ok(selected&&selected.action.kind==="blitz",name+" missing hybrid approach");
  assert.equal(selected.pathSource,"drefsante-short");
  if(selected.action.kind!=="blitz")throw Error("expected blitz");
  const last=selected.action.path.at(-1)!.destination,ref=expected.find(r=>Number(r[3])===last.y*26+last.x)!;
  assert.ok(ref,name+" selected a nonnative approach");
  const path=selected.action.path;
  assert.equal([actor.position!.y*26+actor.position!.x,...path.map(e=>e.destination.y*26+e.destination.x)].join(":"),ref[7]);
  const p=Math.fround(Number(ref[5])),cost=Number(ref[4]);
  assert.equal(selected.pMove,cost+1>actor.ma?Math.fround(p*luglNativeRush(actor.skills.includes("Sure Feet"))):p);
 }
 assert.equal(checked,10);
});
