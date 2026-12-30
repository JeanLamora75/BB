import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {estimateNativeCombat} from "./drefsante-block-metrics.js";
import type {MatchState,Player} from "./state.js";
import {beginTurn} from "./activation.js";
const file="engines/v4-hybrid/tools/drefsante-tactical-native.txt";
const arr=(s:string)=>s==="-"?[]:s.split(",");
const p=(id:string,side:0|1,x:number,y:number,st:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
test("D11 native combat odds on the JAR-generated 1040-case matrix",()=>{
 const rows=readFileSync(file,"utf8").trim().split(/\r?\n/).filter(s=>s.startsWith("ORACLE|C|"));
 assert.equal(rows.length,1040);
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
});
