import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {MatchState,Player,Side} from "./state.js";
import {beginTurn} from "./activation.js";
import {reserveNativePicker} from "./drefsante-picker.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {selectNativeSecondPlayer} from "./drefsante-second-player.js";
const p=(id:string,side:Side,x:number,y:number,ag:number,skills:readonly string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st:3,ag,av:8,skills,used:false});
const coords=[[0,0],[6,9],[7,8],[4,11],[8,10],[2,2],[6,5],[7,6]] as const;
test("D07 second player: native selection, admissible tied destination and ordered path comparison",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-second-player-native.txt","utf8").trim().split(/\r?\n/);
 assert.equal(rows.length,64);
 const errors:string[]=[];let exactPath=0,proposals=0;
 for(const row of rows){
  const [,,layoutRaw,skill,excluded,actor,gate,combined,second,route,except]=row.split("|"),layout=Number(layoutRaw);
  const players=[p("a",0,6,7,4,["Sure Hands"])];
  if(layout!==0){const [x,y]=coords[layout]!;players.push(p("b",0,x,y,3,skill==="-"?[]:[skill!]));}
  if([4,6,7].includes(layout))players.push(p("c",0,10,10,3,[]));
  if([3,4,7].includes(layout))players.push(p("e",1,9,7,3,[]));
  if(layout===7)players.push(p("f",1,9,9,3,[]));
  const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:"loose",position:{x:8,y:8}}};
  const t=beginTurn(s),ex=new DrefsanteDecisionExclusions(),picker=reserveNativePicker(t,ex)!;
  if(excluded==="true"&&layout!==0)ex.addException(players[1]!,"fixture");
  if(picker.player.id!==actor||Math.abs(picker.pathProbability-Number(gate))>1e-12||Math.abs(picker.combinedEstimate-Number(combined))>1e-12)errors.push(row+" => picker "+picker.player.id+" "+picker.pathProbability+" "+picker.combinedEstimate);
  const selected=selectNativeSecondPlayer(t,picker.player,ex,{playerValue:()=>0});
  if([...ex.getExceptions()].sort().join(",")!==except)errors.push(row+" => exclusions");
  if(second==="-"){if(selected)errors.push(row+" => unexpected "+selected.player.id);continue;}
  proposals++;
  if(!selected||selected.player.id!==second){errors.push(row+" => actor "+selected?.player.id);continue;}
  const nativeDestination=Number(route!.split(",").at(-1));
  if(!selected.optimalDestinations.includes(nativeDestination))errors.push(row+" => destinations "+selected.optimalDestinations.join(","));
  const start=selected.player.position!;
  const actual=[start.y*26+start.x,...selected.action.path.map(e=>e.destination.y*26+e.destination.x)].join(",");
  if(actual===route)exactPath++;
 }
 console.log("D07_SECOND_COMPARISON",JSON.stringify({cases:rows.length,proposals,exactPath,errors:errors.length}));
 assert.equal(errors.length,0,errors.slice(0,20).join("\n"));
});
