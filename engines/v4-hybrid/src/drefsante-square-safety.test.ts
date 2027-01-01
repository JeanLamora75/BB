import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ReachCache} from "./reach-cache.js";
import {assessNativeSquareSafety} from "./drefsante-square-safety.js";
import type {MatchState,Player,Side} from "./state.js";
const mk=(id:string,side:Side,x:number,y:number,ma=6,skills:readonly string[]=[],posture:Player["posture"]="standing",used=false):Player=>({id,side,position:{x,y},posture,ma,st:3,ag:3,av:8,skills,used});
function scenario(n:number):MatchState{
 return {width:26,height:15,half:1,activeSide:0,turns:[1,1],score:[0,0],rerolls:[0,0],ball:n?{kind:"loose",position:{x:10,y:10}}:{kind:"offPitch"},
 players:[mk("a",0,5,7),mk("b",0,8,7,6,["Sprint"],"standing",true),mk("c",0,17,10,6,["Jump Up"],"prone"),mk("d",1,12,8,n?4:6),mk("e",1,20,3,6,["Sprint"]),mk("f",1,2,2,n?1:6),mk("g",1,7,6,6,["Jump Up"],"prone"),mk("h",1,16,11,6,[],"stunned")]};
}
test("D09 every square for both teams on native boards including Sprint, prone, stunned, ball and diagonal obstacles",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-safety-native.txt","utf8").trim().split(/\r?\n/).filter(s=>s.startsWith("ORACLE|S|"));
 assert.equal(rows.length,1560);
 const maps=[0,1].map(n=>[assessNativeSquareSafety(scenario(n),0),assessNativeSquareSafety(scenario(n),1)]);
 const mismatches:string[]=[];
 for(const row of rows){
  const [,,n,side,idx,...expected]=row.split("|");
  const s=maps[Number(n)]![Number(side)]!.get(Number(idx))!;
  const actual=[s.security,String(s.distanceFromTouchdown),...[s.contact,s.reach,s.reachOneGfi,s.reachTwoGfi].map(list=>[...list].sort().join(","))];
  if(actual.join("|")!==expected.join("|"))mismatches.push(row+" => "+actual.join("|"));
 }
 assert.equal(mismatches.length,0,mismatches.slice(0,20).join("\n"));
});

test("D09 geometric exposure is independent of action availability and preserves cumulative threat tiers",()=>{
 const board=scenario(0);
 const fresh=assessNativeSquareSafety(board,1);
 const used=assessNativeSquareSafety({...board,players:board.players.map(p=>({...p,used:true}))},1);
 assert.deepEqual(used,fresh);
 for(const q of fresh.values()){
  assert.ok(q.reach.every(id=>q.reachOneGfi.includes(id)));
  assert.ok(q.reachOneGfi.every(id=>q.reachTwoGfi.includes(id)));
 }
 const limited=assessNativeSquareSafety(board,1,new Map([["a",{movementSpent:6,remainingGfi:0}]]));
 assert.ok([...fresh.values()].some(q=>q.reach.includes("a")));
 assert.ok([...limited.values()].every(q=>!q.reach.includes("a")));
 assert.deepEqual([...limited.values()].map(q=>q.contact),[...fresh.values()].map(q=>q.contact));
});

test("D09 geometric contact does not imply a legal movement destination",()=>{
 const board=scenario(0);
 const safety=assessNativeSquareSafety(board,0);
 const occupied=7*26+8;
 assert.ok(safety.get(occupied)!.contact.includes("g"));
 const standing={...board,players:board.players.map(p=>p.id==="g"?{...p,posture:"standing" as const}:p)};
 const paths=new ReachCache().drefsante(standing,"g").bestPaths;
 assert.equal(paths.has(occupied),false);
 assert.ok(assessNativeSquareSafety(standing,0).get(occupied)!.contact.includes("g"));
});
