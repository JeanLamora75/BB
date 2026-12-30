import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {MatchState,Player,Side} from "./state.js";
import {beginTurn} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {reserveNativePicker} from "./drefsante-picker.js";
const p=(id:string,side:Side,x:number,y:number,ag:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st:3,ag,av:8,skills,used:false});
test("D07 native picker, internal estimate and ordered path on 168 boards",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-picker-native.txt","utf8").trim().split(/\r?\n/);
 assert.equal(rows.length,168);
 const errors:string[]=[];
 for(const row of rows){
  const [,,n,ag,skill,rain,actor,prob,path]=row.split("|"),k=Number(n)%4;
  const players=[p("a",0,6,7,Number(ag),skill==="-"?[]:[skill!]),p("b",0,6,9,3,[])];
  if(k===1||k===2)players.push(p("c",1,9,7,3,[]));
  if(k===2)players.push(p("d",1,9,9,3,[]));
  const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"loose",position:{x:8,y:8}}};
  let t=beginTurn(s);
  if(k===3)t={...t,match:{...t.match,players:t.match.players.map(q=>q.id==="b"?{...q,used:true}:q)}};
  const ex=new DrefsanteDecisionExclusions(),actual=reserveNativePicker(t,ex,{rain:rain==="1"});
  if(!actual){if(actor!=="-")errors.push(row+" => -");continue;}
  if(actual.action.kind!=="move"){errors.push(row+" => "+actual.action.kind);continue;}
  const pos=actual.player.position!,route=[pos.y*26+pos.x,...actual.action.path.map(e=>e.destination.y*26+e.destination.x)].join(",");
  if(actor!==actual.player.id||Math.abs(Number(prob)-actual.combinedEstimate)>1e-12||route!==path)errors.push(row+" => "+actual.player.id+"|"+actual.combinedEstimate+"|"+route);
  assert.equal(ex.allows(actual.player.id,"move"),false);
 }
 assert.equal(errors.length,0,errors.slice(0,20).join("\n"));
});
