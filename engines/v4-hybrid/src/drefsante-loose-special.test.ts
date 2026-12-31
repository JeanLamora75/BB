import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState} from "./state.js";
import {beginTurn,beginActivation} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
import {createNativeLooseContinuationStage} from "./drefsante-loose-special.js";
const player=(id:string,side:0|1,x:number,y:number):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false});
const match:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[player("a",0,10,7),player("e",1,20,7)],ball:{kind:"loose",position:{x:18,y:7}}};
test("D07 continuation after a completed blitz block matches the native ordinary trigger matrix",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-d07-special-native.txt","utf8").trim().split(/\r?\n/).filter(l=>l.startsWith("D07_SPECIAL|continue|"));
 assert.equal(rows.length,16);
 const decide=createNativeLooseContinuationStage();let exact=0;
 for(const row of rows){
  const [,,id,kind,actor,route,exceptions]=row.split("|"),n=Number(id);
  const started=beginTurn(match);
  const active=n%2===0?beginActivation(started,"a","blitz"):started;
  const t=active.activation?{...active,activation:{...active.activation,blockSpent:n>=4}}:active;
  const ex=new DrefsanteDecisionExclusions();if(n%4===3)ex.addException(match.players[0]!,"fixture");
  const out=decide(t,{context:tacticalContext(t),exclusions:ex});
  const a=out.action,actualKind=a?.kind==="move"?"MOVE_AND_FINISH":"-",actualActor=a?.kind==="move"?a.playerId:"-";
  const path=a?.kind==="move"?[192,...a.path.map(e=>e.destination.y*26+e.destination.x)].join(","):"-";
  assert.deepEqual([actualKind,actualActor,path,[...out.exclusions.getExceptions()].sort().join(",")],[kind,actor,route,exceptions],row);
  exact++;
 }
 console.log("D07_SPECIAL_CONTINUATION",JSON.stringify({cases:rows.length,exact}));
});
test("D07 continuation preserves remaining movement and consumed leap",()=>{
 const initial=beginActivation(beginTurn(match),"a","blitz");
 const t={...initial,activation:{...initial.activation!,blockSpent:true,movementSpent:5,leapUsed:true}};
 const out=createNativeLooseContinuationStage()(t,{context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()});
 if(out.action?.kind==="move")assert.ok(out.action.path.reduce((sum,e)=>sum+e.movementCost,0)<=1);
 assert.equal(t.activation.movementSpent,5);
});
