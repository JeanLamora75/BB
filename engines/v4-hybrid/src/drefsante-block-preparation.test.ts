import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import type {Player,MatchState,Side} from "./state.js";
import {beginTurn} from "./activation.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {chooseNativeBlockPreparation} from "./drefsante-block-preparation.js";
const p=(id:string,side:Side,x:number,y:number,st:number,skills:readonly string[],posture:Player["posture"]="standing"):Player=>({id,side,position:{x,y},posture,ma:6,st,ag:3,av:8,skills,used:false});
test("D12 native real preparation actor and ordered path across 84 boards",()=>{
 const rows=readFileSync("engines/v4-hybrid/tools/drefsante-preparation-native.txt","utf8").trim().split(/\r?\n/);
 assert.equal(rows.length,84);
 const errors:string[]=[];
 for(const row of rows){
  const [,,n,stA,stB,threshold,actor,path]=row.split("|"),k=Number(n)%7;
  const a=p("a",0,10,7,Number(stA),["Block"]),b=p("b",1,11,7,Number(stB),[]);
  let players=[a,b,p("c",0,7,6,3,["Guard"]),p("d",0,7,8,3,["Block"]),p("e",0,8,9,3,[])];
  if(k===1||k===2)players.push(p("f",1,10,6,3,k===2?["Guard"]:[]));
  if(k===3)players.push(p("g",0,11,6,3,["Guard"],"prone"));
  if(k===5)players.push(p("f",1,8,6,3,[]));
  const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:k===6?{kind:"carried",playerId:"c"}:{kind:"offPitch"}};
  let t=beginTurn(s);
  if(k===4)t={...t,match:{...t.match,players:t.match.players.map(q=>q.id==="c"?{...q,used:true}:q)}};
  const ex=new DrefsanteDecisionExclusions();ex.addException(a,"blocker");
  const actual=chooseNativeBlockPreparation(t,a,b,a.position!,false,Number(threshold),ex);
  if(!actual){if(actor!=="-")errors.push(row+" => -");continue;}
  if(actual.kind!=="move"){errors.push(row+" => "+actual.kind);continue;}
  const pos=t.match.players.find(p=>p.id===actual.playerId)!.position!;
  const route=[pos.y*26+pos.x,...actual.path.map(e=>e.destination.y*26+e.destination.x)].join(",");
  if(actual.playerId!==actor||route!==path)errors.push(row+" => "+actual.playerId+"|"+route);
 }
 assert.equal(errors.length,0,errors.slice(0,20).join("\n"));
});
