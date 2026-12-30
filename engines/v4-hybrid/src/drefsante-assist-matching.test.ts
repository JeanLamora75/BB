import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {matchNativeAssisters,prepareNativeAssisters,type NativeAssistSquare} from "./drefsante-assist-matching.js";
import {beginTurn} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import type {MatchState,Player,Side} from "./state.js";
const p=(id:string,side:Side,x:number,y:number,st:number,skills:readonly string[],posture:Player["posture"]="standing",used=false):Player=>({id,side,position:{x,y},posture,ma:6,st,ag:3,av:8,skills,used});
function scenario(n:number):MatchState{
 return {width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players:[
  p("a",0,10,7,3,["Block"]),p("b",1,11,7,3,[]),p("c",0,7,6,3,["Guard"],"standing",n%3===2),p("d",0,8,7,3,[],n%3===1?"prone":"standing"),p("e",0,8,9,4,["Block"]),p("f",0,7,8,3,["Dodge"]),p("g",1,14,9,3,[]) ]};
}
test("D12 native matching and real R2 paths on six native support scenarios",()=>{
 const lines=readFileSync("engines/v4-hybrid/tools/drefsante-assist-native.txt","utf8").trim().split(/\r?\n/).map(x=>x.split("|"));
 for(let n=0;n<6;n++){
  const t=beginTurn(scenario(n));
  const rows=lines.filter(x=>x[2]===String(n));
  const squares:NativeAssistSquare[]=rows.filter(x=>x[1]==="Q").map(x=>({index:Number(x[3]),gain:Number(x[4]),guardOnly:x[5]==="1"}));
  const probabilities=new Map(rows.filter(x=>x[1]==="P").map(x=>[x[4]+":"+x[3],Number(x[5])]));
  const expected=rows.filter(x=>x[1]==="A").map(x=>({square:Number(x[3]),playerId:x[4],gain:Number(x[5])}));
  const actors=scenario(n).players.filter(p=>["c","d","e","f"].includes(p.id)&&!p.used).map(player=>({player}));
  const options={bestBlitzer:n>=3?"e":undefined};
  const match=matchNativeAssisters(t.match,squares,actors,(p,s)=>probabilities.get(p.id+":"+s)??0,options.bestBlitzer);
  assert.deepEqual(match,expected,"native matching scenario "+n);
  const excluded=new DrefsanteDecisionExclusions();
  if(n%3===2)excluded.addException(t.match.players.find(p=>p.id==="c")!,"not available");
  // beginTurn resets used: restore native availability via decision exclusion.
  const real=prepareNativeAssisters(t,"a",squares,excluded,options);
  assert.deepEqual(real.map(({action,...a})=>a),expected,"native Reach matching scenario "+n);
  assert.ok(real.every(r=>r.action.kind==="move"&&r.action.path.length>0));
 }
});
test("D12 strict threshold, Guard and one actor per assignment",()=>{
 const actors=scenario(0).players.filter(p=>["c","d"].includes(p.id)).map(player=>({player}));
 const result=matchNativeAssisters({width:26,height:15},[{index:166,gain:2,guardOnly:true},{index:218,gain:1,guardOnly:false}],actors,(p,q)=>q===166&&p.id==="c"?.95:1);
 assert.deepEqual(result,[{square:218,playerId:"c",gain:1}]);
});
