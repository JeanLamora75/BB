import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {MatchState,Player,Side} from "./state.js";
import {beginTurn} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {createNativeLooseApproachStage,createNativeUnreachablePlayersStage,collectNativeLooseApproachCandidates} from "./drefsante-loose-approach.js";
import {createNativeLooseCombatStage,nativeBlitzCaseHash,nativeBlitzBlockHash} from "./drefsante-loose-combat.js";
import {createNativeLooseReceiverStage,createNativeLooseRiseStage} from "./drefsante-loose-receiver.js";
import {createNativeLooseBallStage,nativePickupAndScoreStage} from "./drefsante-loose-ball.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";
const p=(id:string,side:Side,x:number,y:number,st:number,skills:readonly string[],posture:Player["posture"]="standing"):Player=>({id,side,position:{x,y},posture,ma:6,st,ag:3,av:8,skills,used:false});
const apos=[[6,7],[2,2],[7,7],[10,7],[15,7],[2,12],[15,10],[7,6]] as const;
function fixture(n:number){
 const layout=Math.floor(n/4),variant=Math.floor(n/2)%2,excluded=n%2===1,[x,y]=apos[layout]!;
 const players=[p("a",0,x,y,variant===0?3:4,variant===0?[]:["Block"],layout===3?"prone":"standing")];
 if([0,2,4,7].includes(layout))players.push(p("b",0,5,10,3,[]));
 if([1,5].includes(layout))players.push(p("b",0,18,12,3,[]));
 if([2,3,4,7].includes(layout))players.push(p("e",1,9,7,3,[]));
 if([4,7].includes(layout))players.push(p("f",1,9,9,3,[]));
 if(layout===6)players.push(p("e",1,22,10,3,[]));
 const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"loose",position:{x:layout===6?2:8,y:8}}};
 const t=beginTurn(match),ex=new DrefsanteDecisionExclusions();if(excluded)ex.addException(players[0]!,"fixture");
 const state:NativeDecisionState={context:tacticalContext(t),exclusions:ex};
 return {t,state,ball:match.ball.kind==="loose"?match.ball.position:{x:0,y:0}};
}
function route(t:ReturnType<typeof beginTurn>,s:NativeDecisionState):string{
 const a=s.action;if(!a||a.kind==="endTurn"||!("path" in a))return "-";
 const origin=t.match.players.find(p=>p.id===a.playerId)!.position!;
 return [origin.y*26+origin.x,...a.path.map(e=>e.destination.y*26+e.destination.x),...(a.kind==="blitz"?[t.match.players.find(p=>p.id===a.targetId)!.position!.y*26+t.match.players.find(p=>p.id===a.targetId)!.position!.x]:[])].join(",");
}
test("D07 directly observed selection matrix: scoring stub, unreachable players, approach and targeted combat",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-final-native.txt","utf8").trim().split(/\r?\n/);
 const stats:Record<string,{cases:number;decisions:number;destinations:number;paths:number;errors:string[]}>={};
 for(const row of rows){
  const [tag,branch,id,kind,actor,nativePath,except]=row.split("|");
  if(tag==="D07_SCORE_STUB"){
   const f=fixture(Number(branch));assert.equal(id,"NULL");assert.equal(nativePickupAndScoreStage(f.t,f.state,.5),f.state);continue;
  }
  if(branch==="entry")continue; // shared receiver/continuation stages tested separately.
  const f=fixture(Number(id)),s=f.state,t=f.t;
  let actual:NativeDecisionState;
  if(branch==="closer99"||branch==="closer87")actual=createNativeLooseApproachStage()(t,s,branch==="closer99"?.99:.87);
  else if(branch==="unreachable")actual=createNativeUnreachablePlayersStage()(t,s);
  else actual=createNativeLooseCombatStage(true)(t,s,.88,branch==="clear88"?.88:.5);
  const count=stats[branch!]??={cases:0,decisions:0,destinations:0,paths:0,errors:[]};count.cases++;
  const act=actual.action,actualKind=act?act.kind==="move"?"MOVE_AND_FINISH":act.kind.toUpperCase():"-",actualActor=act&&act.kind!=="endTurn"?act.playerId:"-";
  const path=route(t,actual);
  if(actualKind===kind&&actualActor===actor){
   count.decisions++;
   if(path.split(",").at(-1)===nativePath?.split(",").at(-1))count.destinations++;
   if(path===nativePath)count.paths++;
  }else count.errors.push(row+" => "+actualKind+"|"+actualActor+"|"+path);
 }
 for(const [branch,s] of Object.entries(stats)){
  console.log("D07_BRANCH_COMPARISON",branch,JSON.stringify(s));
  assert.equal(s.cases,32);
  assert.equal(s.decisions,s.cases,branch+": "+s.errors.join("\n"));
  if(branch==="closer99"||branch==="closer87"||branch==="unreachable"||branch==="clear88"||branch==="clear50"){
   assert.equal(s.destinations,s.cases,branch+" destination");
   assert.equal(s.paths,s.cases,branch+" route");
  }
 }
 // Exact destinations and paths remain separately reported; ties require
 // their own native-repeat qualification.
});
test("D07 native approach candidate set differential, all 80 roster/threshold rows",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-approach-native.txt","utf8").trim().split(/\r?\n/);
 const differences:string[]=[];let equal=0;
 for(const row of rows){
  const [,,id,threshold,expectedRaw]=row.split("|");
  const f=fixture(Number(row.split("|")[1])),p=f.t.match.players.find(p=>p.id===id)!;
  const expected=new Map((expectedRaw?expectedRaw.split(","):[]).map(x=>{const [k,v]=x.split(":");return [Number(k),Number(v)];}));
  const actual=new Map(collectNativeLooseApproachCandidates(f.t,p,f.ball,Number(threshold)).map(c=>[c.node.position.y*26+c.node.position.x,c.node.probability]));
  const missing=[...expected.keys()].filter(k=>!actual.has(k)||Math.abs(expected.get(k)!-actual.get(k)!)>1e-12);
  const extra=[...actual.keys()].filter(k=>!expected.has(k));
  if(!missing.length&&!extra.length)equal++;else differences.push(row.split("|").slice(0,4).join("|")+" missing="+missing.join(",")+" extra="+extra.join(","));
 }
 assert.equal(rows.length,80);
 console.log("D07_APPROACH_SET_COMPARISON",JSON.stringify({cases:rows.length,equal,differences}));
 assert.equal(equal,rows.length,differences.join("\n"));
});

test("D07 native generic combat direct comparison (64 states, diagnostic)",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-extra-native.txt","utf8").trim().split(/\r?\n/);
 const stats:Record<string,{cases:number;decisions:number;destinations:number;paths:number;differences:string[]}>={};
 for(const row of rows){
  const [,branch,id,kind,actor,nativePath]=row.split("|");
  if(branch!=="ordinary88"&&branch!=="ordinary50")continue;
  const {t,state}=fixture(Number(id)),actual=createNativeLooseCombatStage(false)(t,state,branch==="ordinary88"?.88:.5,.88);
  const act=actual.action,actualKind=act?act.kind==="move"?"MOVE_AND_FINISH":act.kind.toUpperCase():"-",actualActor=act&&act.kind!=="endTurn"?act.playerId:"-";
  const path=route(t,actual),count=stats[branch]??={cases:0,decisions:0,destinations:0,paths:0,differences:[]};count.cases++;
  if(actualKind===kind&&actualActor===actor){count.decisions++;if(path.split(",").at(-1)===nativePath?.split(",").at(-1))count.destinations++;if(path===nativePath)count.paths++;}
  if(actualKind!==kind||actualActor!==actor||path!==nativePath)count.differences.push(row+" => "+actualKind+"|"+actualActor+"|"+path);
 }
 for(const [branch,s] of Object.entries(stats)){assert.equal(s.cases,32);console.log("D07_GENERIC_COMBAT_COMPARISON",branch,JSON.stringify(s));assert.equal(s.decisions,s.cases,s.differences.join("\n"));assert.equal(s.paths,s.cases,s.differences.join("\n"));}
 assert.equal(rows.length,128);
});

test("D07 receiver and pre-risk rise differential (64 direct native cases)",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-extra-native.txt","utf8").trim().split(/\r?\n/);
 const rise=createNativeLooseRiseStage((t,s)=>{assert.ok(t.match.players.every(p=>!p.skills.includes("Stab")));return s;});
 const receiver=createNativeLooseReceiverStage({riseBeforeRisk:rise});
 const stats:Record<string,{cases:number;decisions:number;destinations:number;paths:number;exceptions:number;differences:string[]}>={};
 for(const row of rows){
  const [,branch,id,kind,actor,nativePath,except]=row.split("|");if(branch!=="receiver"&&branch!=="rise")continue;
  const {t,state}=fixture(Number(id)),actual=branch==="receiver"?receiver(t,state,.99):rise(t,state);
  const act=actual.action,actualKind=act?act.kind==="move"?"MOVE_AND_FINISH":act.kind.toUpperCase():"-",actualActor=act&&act.kind!=="endTurn"?act.playerId:"-";
  const path=route(t,actual),count=stats[branch]??={cases:0,decisions:0,destinations:0,paths:0,exceptions:0,differences:[]};count.cases++;
  const actualExcept=[...actual.exclusions.getExceptions()].sort().join(",");
  if(actualExcept===except)count.exceptions++;
  if(actualKind===kind&&actualActor===actor){count.decisions++;if(path.split(",").at(-1)===nativePath?.split(",").at(-1))count.destinations++;if(path===nativePath)count.paths++;}
  if(actualKind!==kind||actualActor!==actor||path!==nativePath||actualExcept!==except)count.differences.push(row+" => "+actualKind+"|"+actualActor+"|"+path+"|"+actualExcept);
 }
 for(const [branch,s] of Object.entries(stats)){assert.equal(s.cases,32);console.log("D07_RECEIVER_RISE_COMPARISON",branch,JSON.stringify(s));assert.equal(s.decisions,s.cases,s.differences.join("\n"));assert.equal(s.paths,s.cases,s.differences.join("\n"));assert.equal(s.exceptions,s.cases,s.differences.join("\n"));}
});

test("D07 integrated loose-ball entry, direct native ordinary fixtures",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-final-native.txt","utf8").trim().split(/\r?\n/).filter(x=>x.startsWith("D07_FINAL|entry|"));
 const noSkill=(skill:string)=>(t:ReturnType<typeof beginTurn>,s:NativeDecisionState)=>{if(!s.action)assert.ok(t.match.players.every(p=>!p.skills.includes(skill)));return s;};
 const rise=createNativeLooseRiseStage(noSkill("Stab"));
 const decide=createNativeLooseBallStage({secondPlayerOptions:{playerValue:()=>0},continueMovedPlayer:(t,s)=>{if(!s.action)assert.equal(t.activation,null);return s;},warmOpponentReach:()=>{},riseBeforeRisk:rise,stabBlitz:noSkill("Stab"),bomb:noSkill("Bombardier"),
  awayFromStronger:(t,s)=>{if(!s.action)assert.ok(t.match.players.every(p=>p.side!==t.match.activeSide||p.used||!s.exclusions.allows(p.id,"move")||!p.position||!t.match.players.some(o=>o.side!==p.side&&o.position&&Math.max(Math.abs(o.position.x-p.position!.x),Math.abs(o.position.y-p.position!.y))===1&&o.st>p.st)));return s;},
  foulWithoutSupport:(t,s)=>{if(!s.action)assert.ok(t.match.players.every(p=>p.side===t.match.activeSide||p.posture==="standing"));return s;},
  endTurn:(_,s)=>s.action?s:{...s,action:{kind:"endTurn"}}});
 let decisions=0,paths=0,exceptions=0;const differences:string[]=[];
 for(const row of rows){
  const [,,id,kind,actor,nativePath,except]=row.split("|"),{t,state,ball}=fixture(Number(id)),actual=decide(t,state),act=actual.action;
  const last=act&&"path" in act?act.path.at(-1)?.destination:undefined;
  const actualKind=act?act.kind==="endTurn"?"ENDTURN":act.kind==="move"?(last&&last.x===ball.x&&last.y===ball.y?"MOVE":"MOVE_AND_FINISH"):act.kind.toUpperCase():"-";
  const actualActor=act?.kind==="endTurn"?"~":act?.playerId??"-",path=route(t,actual),actualExcept=[...actual.exclusions.getExceptions()].sort().join(",");
  if(actualKind===kind&&actualActor===actor){decisions++;if(path===nativePath)paths++;}
  if(actualExcept===(except==="~null"?"":except))exceptions++;
  if(actualKind!==kind||actualActor!==actor||path!==nativePath||actualExcept!==(except==="~null"?"":except))differences.push(row+" => "+actualKind+"|"+actualActor+"|"+path+"|"+actualExcept);
 }
 console.log("D07_ENTRY_COMPARISON",JSON.stringify({cases:rows.length,decisions,paths,exceptions,differences}));assert.equal(rows.length,32);assert.equal(decisions,32,differences.join("\n"));assert.equal(paths,32,differences.join("\n"));assert.equal(exceptions,32,differences.join("\n"));
});

test("D07 native composite blitz hash reproduces stable oracle keys",()=>{
 const examples=[
  {square:192,route:[197,170,143,142,167],dice:2,push:8/36,ko:.75,turnover:1/36,caseHash:1072932940,blockHash:915129753},
  {square:190,route:[163],dice:2,push:8/36,ko:.75,turnover:1/36,caseHash:1072910682,blockHash:857849193},
  {square:164,route:[163],dice:2,push:8/36,ko:.75,turnover:1/36,caseHash:1072885696,blockHash:113466281},
  {square:307,route:[275,250,251,278,279,280],dice:2,push:.18518518518518517,ko:.625,turnover:.18981481481481477,caseHash:1073068069,blockHash:-1022318168}
 ];
 for(const x of examples){const ch=nativeBlitzCaseHash(x.square,x.route,null,1);assert.equal(ch,x.caseHash);assert.equal(nativeBlitzBlockHash(x.square,x.dice,x.push,x.ko,x.turnover,ch),x.blockHash);}
});
