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

import {beginTurn} from "./activation.js";
const moveOptions={facts:()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false})};
function carrierCycle(x:number):ActionCycle{
 const p:Player={id:"carrier",side:0,position:{x,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:["Dodge"],used:false};
 const m:MatchState={...initial,players:[p],ball:{kind:"carried",playerId:p.id}};
 return executeCycleAction({state:{kind:"turn",turn:beginTurn(m),seed:12345},skills:null},{kind:"activate",playerId:p.id,activation:"move"},config);
}
test("cycle preserves activation and skill resources across real movement steps",()=>{
 let c=carrierCycle(10);
 for(const x of [11,12]){
  c=executeCycleAction(c,{kind:"move",destination:{x,y:7},options:moveOptions},config);
  if(c.state.kind!=="turn")throw new Error("expected continuing turn");
  assert.deepEqual(c.state.turn.match.players[0]!.position,{x,y:7});
  assert.equal(c.state.turn.activation?.movementSpent,x-10);
  assert.equal(c.skills?.dodge,true);
  assert.equal(c.state.seed,12345);
 }
 c=executeCycleAction(c,{kind:"finish"},config);
 if(c.state.kind!=="turn")throw new Error("expected turn");
 assert.equal(c.state.turn.match.players[0]!.used,true);
 assert.equal(c.skills,null);
});
test("real scoring movement schedules next drive without retaining activation",()=>{
 const c=executeCycleAction(carrierCycle(24),{kind:"move",destination:{x:25,y:7},options:moveOptions},config);
 assert.equal(c.state.kind,"setup");
 if(c.state.kind!=="setup")throw new Error("expected setup");
 assert.deepEqual(c.state.match.score,[1,0]);
 assert.equal(c.state.receivingSide,1);
 assert.equal(c.state.nextSide,1);
 assert.equal(c.state.match.ball.kind,"offPitch");
 assert.equal(c.skills,null);
});

import {rollD6} from "./state.js";
function rushCycle(...faces:number[]):ActionCycle{
 const c=carrierCycle(10);
 if(c.state.kind!=="turn"||!c.state.turn.activation)throw new Error("expected activation");
 let seed=1;
 for(;seed<100000;seed++){
  let s=seed;
  if(faces.every(f=>{const r=rollD6(s);s=r.seed;return r.value===f;}))break;
 }
 assert.ok(seed<100000);
 return {...c,state:{...c.state,seed,turn:{...c.state.turn,activation:{...c.state.turn.activation,movementSpent:6}}}};
}
const carrierOptions={facts:()=>({...moveOptions.facts(),onBall:true})};
test("cycle persists consumed team reroll and closes activation on subsequent failed rush",()=>{
 let c=executeCycleAction(rushCycle(1,6,1),{kind:"move",destination:{x:11,y:7},options:carrierOptions},config);
 if(c.state.kind!=="turn")throw new Error("expected continuing turn");
 assert.equal(c.state.turn.match.rerolls[0],1);
 assert.equal(c.state.turn.resources.teamReroll,false);
 assert.equal(c.state.turn.activation?.movementSpent,7);
 c=executeCycleAction(c,{kind:"move",destination:{x:12,y:7},options:carrierOptions},config);
 if(c.state.kind!=="turn")throw new Error("expected opposing turn");
 assert.equal(c.state.turn.match.activeSide,1);
 assert.deepEqual(c.state.turn.match.turns,[1,1]);
 assert.equal(c.state.turn.match.rerolls[0],1);
 assert.equal(c.state.turn.resources.teamReroll,true);
 assert.equal(c.state.turn.activation,null);
 assert.equal(c.skills,null);
 assert.notEqual(c.state.turn.match.players[0]!.posture,"standing");
});

function combatCycle(kind:"block"|"blitz",faces:number[]):ActionCycle{
 const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
 const d:Player={...a,id:"d",side:1,position:{x:6,y:7}};
 const m:MatchState={...initial,players:[a,d],ball:{kind:"carried",playerId:"d"}};
 let seed=1;
 for(;seed<100000;seed++){
  let s=seed;
  if(faces.every(f=>{const r=rollD6(s);s=r.seed;return r.value===f;}))break;
 }
 assert.ok(seed<100000);
 const c=executeCycleAction({state:{kind:"turn",turn:beginTurn(m),seed},skills:null},{kind:"activate",playerId:"a",activation:kind},config);
 if(c.state.kind!=="turn"||!c.state.turn.activation)throw new Error("expected activation");
 return kind==="block"?c:{...c,state:{...c.state,turn:{...c.state.turn,activation:{...c.state.turn.activation,movementSpent:6}}}};
}
const combatOptions={surf:false,follow:()=>false,rushFacts:moveOptions.facts()};
test("normal block closes activation in autonomous cycle",()=>{
 const c=executeCycleAction(combatCycle("block",[6]),{kind:"block",defenderId:"d",options:combatOptions},config);
 if(c.state.kind!=="turn")throw new Error("expected turn");
 assert.equal(c.state.turn.match.activeSide,0);
 assert.equal(c.state.turn.activation,null);
 assert.equal(c.state.turn.match.players[0]!.used,true);
 assert.equal(c.skills,null);
 assert.notEqual(c.state.turn.match.players[1]!.posture,"standing");
});
test("rush blitz retains activation and consumes movement and blitz resource",()=>{
 const c=executeCycleAction(combatCycle("blitz",[6,6]),{kind:"rushBlock",defenderId:"d",options:combatOptions},config);
 if(c.state.kind!=="turn")throw new Error("expected turn");
 assert.equal(c.state.turn.match.activeSide,0);
 assert.equal(c.state.turn.activation?.movementSpent,7);
 assert.equal(c.state.turn.activation?.blockSpent,true);
 assert.equal(c.state.turn.resources.blitz,false);
 assert.ok(c.skills);
 assert.notEqual(c.state.turn.match.players[1]!.posture,"standing");
 assert.throws(()=>executeCycleAction(c,{kind:"rushBlock",defenderId:"d",options:combatOptions},config));
});
