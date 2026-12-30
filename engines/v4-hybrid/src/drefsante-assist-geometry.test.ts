import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState,Side} from "./state.js";
import {nativeBlockImprovementMap} from "./drefsante-assist-geometry.js";
const p=(id:string,side:Side,x:number,y:number,st:number,skills:readonly string[],posture:Player["posture"]="standing"):Player=>({id,side,position:{x,y},posture,ma:6,st,ag:3,av:8,skills,used:false});
test("D12 native ordinary and Guard assistance geometry on 252 maps",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-assist-geometry-native.txt","utf8").trim().split(/\r?\n/);
 assert.equal(rows.length,252);
 const errors:string[]=[];
 for(const row of rows){
  const [,,n,stA,stB,blitz,guard,map]=row.split("|"),k=Number(n)%7;
  const a=p("a",0,blitz==="1"?8:10,7,Number(stA),[blitz==="1"?"Horns":"Block"]),b=p("b",1,11,7,Number(stB),[]);
  const players=[a,b,p("c",0,8,6,3,["Guard"])];
  if([1,2,3].includes(k))players.push(p("d",1,10,6,3,k===2?["Guard"]:[]));
  if(k===3)players.push(p("e",1,10,8,3,[]));
  if(k===4||k===5)players.push(p("f",0,11,6,3,k===5?["Guard"]:[],"prone"));
  if(k===6)players.push(p("g",1,12,8,3,[]),p("h",0,13,9,3,["Titchy"]));
  const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[0,0],players,ball:k===0?{kind:"loose",position:{x:11,y:8}}:{kind:"offPitch"}};
  const expected=(map??"").split(",").filter(Boolean).map(e=>e.split(":").map(Number));
  const actual=[...nativeBlockImprovementMap(s,a,b,{x:10,y:7},blitz==="1",guard==="1")];
  if(JSON.stringify(actual)!==JSON.stringify(expected))errors.push(row+" => "+actual.map(e=>e.join(":")).join(","));
 }
 assert.equal(errors.length,0,errors.slice(0,20).join("\n"));
});
