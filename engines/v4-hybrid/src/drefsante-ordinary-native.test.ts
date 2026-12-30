import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState,Side} from "./state.js";
import {beginTurn} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {chooseNativeLocalCombat} from "./drefsante-ordinary-decision.js";
const p=(id:string,side:Side,x:number,y:number,st:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
test("D11-D12 native stationary combat, selected actor and ordered action on 48 boards",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-ordinary-native.txt","utf8").trim().split(/\r?\n/);
 assert.equal(rows.length,48);
 const errors:string[]=[];
 for(const row of rows){
  const [,,n,stA,stB,threshold,kind,actor,path]=row.split("|"),k=Number(n)%4;
  const players=[p("a",0,10,7,Number(stA),["Block"]),p("b",1,11,7,Number(stB),[]),p("c",0,17,7,3,k===0?["Block"]:[]),p("d",1,18,7,3,[])];
  if(k===1||k===2)players.push(p("e",0,7,6,3,["Guard"]));
  if(k===3)players.push(p("f",0,15,7,3,[]));
  const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"offPitch"}};
  const t=beginTurn(s),ex=new DrefsanteDecisionExclusions();
  const actual=chooseNativeLocalCombat(t,ex,{assistThreshold:Number(threshold),minSurvival:Number(threshold),prepareStrike:()=>undefined})?.action;
  if(!actual){if(actor!=="-")errors.push(row+" => -");continue;}
  if(actual.kind==="endTurn"){errors.push(row+" => endTurn");continue;}
  let route="",actionType:string=actual.kind;
  if(actual.kind==="move"){
   const pos=t.match.players.find(p=>p.id===actual.playerId)!.position!;
   route=[pos.y*26+pos.x,...actual.path.map(e=>e.destination.y*26+e.destination.x)].join(",");
   actionType="MOVE_AND_FINISH";
  }else if(actual.kind==="block"){
   const pos=t.match.players.find(p=>p.id===actual.targetId)!.position!;
   route=String(pos.y*26+pos.x);actionType="BLOCK";
  }
  if(actionType!==kind||actual.playerId!==actor||route!==path)errors.push(row+" => "+actionType+"|"+actual.playerId+"|"+route);
 }
 assert.equal(errors.length,0,errors.slice(0,20).join("\n"));
});
