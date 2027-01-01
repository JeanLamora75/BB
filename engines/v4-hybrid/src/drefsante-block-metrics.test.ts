import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {estimateNativeCombat} from "./drefsante-block-metrics.js";
import type {MatchState,Player} from "./state.js";
import {beginTurn} from "./activation.js";
const file="engines/v4-hybrid/tools/drefsante-tactical-native.txt";
const arr=(s:string)=>s==="-"?[]:s.split(",");
const p=(id:string,side:0|1,x:number,y:number,st:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
function compareRows(rows:string[],count:number){
 assert.equal(rows.length,count);
 const failures:string[]=[];
 for(const row of rows){
  const [,,stA,stB,as,ds,blitz,gfi,crowd,carry,blizzard,extra,dice,difference,surf,activation,risk,putKo,push]=row.split("|");
  const a=p("a",0,crowd==="1"?1:5,7,Number(stA),arr(as!)),b=p("b",1,crowd==="1"?0:6,7,Number(stB),arr(ds!));
  const players=[a,b];
  if(extra==="assist")players.push(p("c",0,b.position!.x,8,3,["Guard"]));
  if(extra==="mark")players.push(p("c",0,b.position!.x,8,3,[]),p("d",1,b.position!.x,9,3,[]));
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:carry==="1"?{kind:"carried",playerId:"a"}:{kind:"offPitch"}};
  const e=estimateNativeCombat(beginTurn(m),a,b,a.position!,blitz==="1",{gfi:gfi==="1",blizzard:blizzard==="1"});
  const actual=[e.signedDice,e.difference,Number(e.crowd),e.turnoverRisk,e.putKo,e.push];
  const expect=[dice,difference,surf,risk,putKo,push].map(Number);
  if(actual.some((x,i)=>Math.abs(x-expect[i]!)>1e-12))failures.push(row+" => "+actual.join("|"));
 }
 assert.equal(failures.length,0,failures.slice(0,30).join("\n"));
}
test("D11 native combat odds on the JAR-generated 1040-case matrix",()=>compareRows(readFileSync(file,"utf8").trim().split(/\r?\n/).filter(s=>s.startsWith("ORACLE|C|")),1040));
test("D11 extended native Dauntless matrix",{skip:!process.env.D11_EXTENDED_ORACLE},()=>compareRows(readFileSync(process.env.D11_EXTENDED_ORACLE!,"utf8").trim().split(/\r?\n/).filter(s=>s.startsWith("ORACLE|D11|")),120));

import {compareNativeCombatRank,type NativeCombatRank} from "./drefsante-tactical-context.js";
test("D11 native comparator precedence, tolerance and terminal ties",()=>{
 const base:NativeCombatRank={turnSurvival:.75,squarePutKo:.5,carrier:false,blitz:false,ballAndChain:false,strengthDifference:0,supportGain:0,prone:false};
 const cases:readonly [Partial<NativeCombatRank>,Partial<NativeCombatRank>,number][]=[
 [{turnSurvival:.8,carrier:true},{squarePutKo:.9},-1],
 [{turnSurvival:.750005,squarePutKo:.4},{},1],
 [{turnSurvival:.75002,squarePutKo:.4},{},-1],
 [{squarePutKo:.500005,carrier:true},{},1],
 [{squarePutKo:.50002,carrier:true},{},-1],
 [{carrier:true},{blitz:true},1],
 [{blitz:true,ballAndChain:true},{},1],
 [{ballAndChain:true},{strengthDifference:9},-1],
 [{ballAndChain:true,strengthDifference:9},{ballAndChain:true},0],
 [{strengthDifference:1},{supportGain:9},-1],
 [{supportGain:1},{prone:true},-1],
 [{prone:true},{},-1],
 [{},{},0]
 ];
 for(const [a,b,expected] of cases){
  assert.equal(compareNativeCombatRank({...base,...a},{...base,...b}),expected);
  assert.equal(compareNativeCombatRank({...base,...b},{...base,...a}),-expected||0);
 }
 assert.equal(compareNativeCombatRank({...base,carrier:true},{...base,carrier:true}),1);
});

test("D11 completed activation does not repeat trait gates",()=>{
 for(const skills of [["Bone Head"],["Wild Animal"],["Really Stupid"],["Bone Head","Wild Animal"]]){
  const a=p("a",0,5,7,3,skills),b=p("b",1,6,7,3,[]);
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,b],ball:{kind:"offPitch"}};
  const t=beginTurn(m);
  const started={...t,activation:{playerId:"a",kind:"blitz" as const,movementSpent:1,traitRollsDone:true}};
  const expected=estimateNativeCombat(t,a,b,a.position!,true,{activationProbability:1});
  assert.deepEqual(estimateNativeCombat(started,a,b,a.position!,true),expected);
  const pending={...started,activation:{...started.activation,traitRollsDone:false}};
  assert.deepEqual(estimateNativeCombat(pending,a,b,a.position!,true,{activationProbability:.5}),estimateNativeCombat(t,a,b,a.position!,true,{activationProbability:.5}));
 }
});

test("D11 Really Stupid uses native adjacent standing non-stupid teammate rule",()=>{
 const a=p("a",0,5,7,3,["Really Stupid"]),b=p("b",1,6,7,3,[]);
 const h=p("h",0,4,7,3,[]);
 const cases:readonly [readonly Player[],number][]=[
 [[],.5],[[h],5/6],[[{...h,posture:"prone"}],.5],
 [[{...h,skills:["Really Stupid"]}],.5],[[{...h,position:{x:3,y:7}}],.5],
 [[{...h,distracted:true}],5/6],[[{...h,side:1}],.5]
 ];
 for(const [helpers,probability] of cases){
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,b,...helpers],ball:{kind:"offPitch"}};
  const t=beginTurn(m);
  for(const blitz of [false,true])assert.deepEqual(estimateNativeCombat(t,a,b,a.position!,blitz),estimateNativeCombat(t,a,b,a.position!,blitz,{activationProbability:probability}));
 }
});

test("D11 direct native comparator matrix",{skip:!process.env.D11_EXTENDED_ORACLE},()=>{
 const rows=readFileSync(process.env.D11_EXTENDED_ORACLE!,"utf8").split(/\r?\n/).filter(s=>s.startsWith("ORACLE|R11|"));
 assert.equal(rows.length,1728);
 const failures:string[]=[];
 for(const row of rows){
  const [,,sa,sb,skA,skB,ba,bb,survA,koA,survB,koB,expected,carrier,chain]=row.split("|");
  const rank=(st:string,blitz:string,survival:string,ko:string,hasBall:boolean,hasChain:boolean):NativeCombatRank=>({turnSurvival:Number(survival),squarePutKo:Number(ko),carrier:hasBall,blitz:blitz==="true",ballAndChain:hasChain,strengthDifference:Number(st)-3,supportGain:0,prone:false});
  const actual=compareNativeCombatRank(rank(sa!,ba!,survA!,koA!,carrier==="1",(Number(chain)&1)!==0),rank(sb!,bb!,survB!,koB!,carrier==="2",(Number(chain)&2)!==0));
  if(actual!==Number(expected))failures.push(row+" => "+actual);
 }
 assert.equal(failures.length,0,failures.slice(0,30).join("\n"));
});

test("D11 native epsilon and posture boundaries",{skip:!process.env.D11_EXTENDED_ORACLE},()=>{
 const rows=readFileSync(process.env.D11_EXTENDED_ORACLE!,"utf8").split(/\r?\n/).filter(s=>s.startsWith("ORACLE|B11|"));
 assert.equal(rows.length,59);
 const failures:string[]=[];
 for(const row of rows){
  const [,,sa,ka,sb,kb,prone,expected,support]=row.split("|");
  const rank=(s:string,k:string,p:boolean,gain:number):NativeCombatRank=>({turnSurvival:Number(s),squarePutKo:Number(k),carrier:false,blitz:false,ballAndChain:false,strengthDifference:0,supportGain:gain,prone:p});
  const actual=compareNativeCombatRank(rank(sa!,ka!,(Number(prone)&1)!==0,Number(support)&1),rank(sb!,kb!,(Number(prone)&2)!==0,(Number(support)&2)>>1));
  if(actual!==Number(expected))failures.push(row+" => "+actual);
 }
 assert.equal(failures.length,0,failures.join("\n"));
});
