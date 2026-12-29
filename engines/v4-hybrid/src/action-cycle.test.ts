import {test} from "node:test";
import {strict as assert} from "node:assert";
import {scheduleInitialDrive,scheduleKickoff} from "./scheduler.js";
import {executeCycleAction,type ActionCycle} from "./action-cycle.js";
import type {MatchState,Player} from "./state.js";
const players:Player[]=Array.from({length:22},(_,i)=>({id:"p"+i,side:i<11?0:1,position:null,posture:"standing",availability:"reserve",ma:6,st:3,ag:3,av:8,skills:["Dodge"],used:false}));
const initial:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players,ball:{kind:"offPitch"}};
const config={secondHalfReceiver:1 as const,initialRerolls:[2,2] as const};
function scenario(seed:number){
 let c:ActionCycle={state:scheduleKickoff(scheduleInitialDrive(initial,0,seed)).state,skills:null};
 assert.equal(c.state.kind,"turn");
 if(c.state.kind!=="turn")throw new Error("expected turn");
 const p=c.state.turn.match.players.find(p=>p.side===0&&p.position!==null)!;
 c=executeCycleAction(c,{kind:"activate",playerId:p.id,activation:"move"},config);
 assert.equal(c.skills?.dodge,true);
 assert.throws(()=>executeCycleAction(c,{kind:"endTurn"},config),/finish activation/);
 c=executeCycleAction(c,{kind:"finish"},config);
 assert.equal(c.skills,null);
 const trace:unknown[]=[c];
 for(let i=0;i<32;i++){
  if(c.state.kind!=="turn")throw new Error("expected turn");
  c=executeCycleAction(c,{kind:"endTurn"},config);
  trace.push(c);
  if(c.state.kind==="setup") {
   c={state:scheduleKickoff(c.state).state,skills:null};
   trace.push(c);
  }
 }
 assert.equal(c.state.kind,"finished");
 if(c.state.kind!=="finished")throw new Error("expected finish");
 assert.equal(c.state.match.half,2);
 assert.deepEqual(c.state.match.turns,[8,8]);
 return trace;
}
test("scripted autonomous lifecycle is reproducible across both halves",()=>{
 const before=JSON.stringify(initial);
 assert.deepEqual(scenario(12345),scenario(12345));
 assert.equal(JSON.stringify(initial),before);
});
