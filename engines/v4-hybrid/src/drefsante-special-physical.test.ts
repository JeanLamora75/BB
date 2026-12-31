import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import {projectLuglMacro,type MacroProjectionOptions} from "./lugl-macro-projection.js";
import type {MatchState,Player} from "./state.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:["Stab"],used:false};
const b:Player={...a,id:"b",side:1,position:{x:6,y:7},skills:[]};
const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,b],ball:{kind:"loose",position:{x:15,y:7}}};
const facts=()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:false});
const options:MacroProjectionOptions={facts,rushFacts:facts(),surf:true,follow:()=>true};
test("D07 Stab matches exact 2d6 armour probability and has no ordinary push",()=>{
 const r=projectLuglMacro(beginTurn(s),{kind:"block",playerId:"a",targetId:"b",strike:"stab"},options,0,512);
 const standing=r.outcomes.filter(o=>o.state.turn.match.players[1]?.posture==="standing").reduce((z,o)=>z+o.probability,0);
 assert.ok(Math.abs(standing-26/36)<1e-6);assert.ok(r.outcomes.every(o=>o.state.turn.match.players[0]?.position?.x===5&&o.state.turn.activation===null));
});
test("D07 foul doubles cause ejection and correlated turnover, consuming foul resource",()=>{
 const t=beginTurn({...s,players:[{...a,skills:[]},{...b,posture:"prone"}]});
 const r=projectLuglMacro(t,{kind:"foul",playerId:"a",targetId:"b",path:[]},options,0,1500);
 const sent=r.outcomes.filter(o=>o.state.turn.match.players[0]?.availability==="sentOff").reduce((z,o)=>z+o.probability,0);
 // 6/36 armour doubles, plus non-double armour breaks (8/36) * 1/6 injury doubles.
 assert.ok(Math.abs(sent-(1/6+8/216))<1e-6,String(sent));assert.ok(r.outcomes.every(o=>!o.state.turn.resources.foul&&o.state.turn.activation===null));
});

import {replayDrefsanteBomb,replayDrefsanteBombExplosion} from "./drefsante-bomb-physical.js";
import {replayBloodLustFeed,replayBloodLustRoll} from "./drefsante-bloodlust-physical.js";
import {beginActivation} from "./activation.js";
import {dispatchNativeTactics} from "./drefsante-dispatch.js";
test("D07 bomb reception creates mandatory rethrow independent of match ball and pass stock",()=>{
 const board={...s,players:[{...a,skills:["Bombardier"]},{...b,position:{x:8,y:7}}]};
 const t=beginTurn(board),r=replayDrefsanteBomb(t,"a",{x:8,y:7},pr=>pr.length===3?2:1);
 assert.equal(r.turn.pendingBomb?.holderId,"b");assert.deepEqual(r.turn.match.ball,s.ball);assert.equal(r.turn.resources.pass,true);
 const never=()=>{throw new Error("ordinary dispatch must be bypassed");};
 const decision=dispatchNativeTactics(r.turn,{availableActorIds:never,cleanCache:never,own:never,opponent:never,fallback:never,modifyForBloodLust:never});
 assert.equal(decision.kind,"throwBomb");if(decision.kind==="throwBomb")assert.equal(decision.playerId,"b");
 assert.throws(()=>projectLuglMacro(r.turn,{kind:"endTurn"},options),/rethrown/);
});
test("D07 bomb centre and neighbours, prone victim does not cause turnover",()=>{
 const t=beginTurn({...s,players:[{...a,posture:"prone"},b]});
 const r=replayDrefsanteBombExplosion(t,{x:5,y:7},()=>0);
 assert.equal(r.turn.match.players[0]?.posture,"prone");assert.equal(r.boundary.kind,"continue");
});
test("D07 Blood Lust failure feeds Thrall without armour, otherwise leaves pitch",()=>{
 const t=beginActivation(beginTurn({...s,players:[{...a,skills:["Blood Lust"],rosterType:"Vampire"},{...b,side:0,rosterType:"Thrall"}]}),"a","move");
 const active=replayBloodLustRoll(t,()=>0);assert.equal(active.activation?.bloodLustActive,true);
 const r=replayBloodLustFeed(active,"a",()=>0);assert.equal(r.fed,true);assert.equal(r.turn.match.players[1]?.posture,"stunned");
 const f=replayBloodLustFeed({...active,match:{...active.match,players:[active.match.players[0]!]}}, "a",()=>0);assert.equal(f.boundary.kind,"turnEnd");assert.equal(f.turn.match.players[0]?.availability,"reserve");
});
test("D07 Stakes modifier on the Undead roster",()=>{
 const r=projectLuglMacro(beginTurn({...s,players:[{...a,skills:["Stab","Stakes"]},{...b,rosterTeam:"UNDEAD"}]}),{kind:"block",playerId:"a",targetId:"b",strike:"stab"},options,0,512);
 const standing=r.outcomes.filter(o=>o.state.turn.match.players[1]?.posture==="standing").reduce((z,o)=>z+o.probability,0);assert.ok(Math.abs(standing-21/36)<1e-6);
});

import {replayDrefsanteFoul} from "./drefsante-special-physical.js";
test("D07 bribe stock consumed before ejection; Chainsaw kickback prevents victim injury",()=>{
 const plain=beginActivation(beginTurn({...s,bribes:[1,0],players:[{...a,skills:[]},{...b,posture:"prone"}]}),"a","foul");
 let n=0;const bribe=replayDrefsanteFoul(plain,"b",()=>n++===0?0:1);
 assert.equal(bribe.turn.match.bribes?.[0],0);assert.equal(bribe.turn.match.players[0]?.availability,undefined);assert.equal(bribe.boundary.kind,"continue");
 const saw=beginActivation(beginTurn({...s,players:[{...a,skills:["Chainsaw"]},{...b,posture:"prone"}]}),"a","foul");
 const kick=replayDrefsanteFoul(saw,"b",()=>0);assert.equal(kick.boundary.kind,"turnEnd");assert.equal(kick.turn.match.players[0]?.posture,"prone");assert.equal(kick.turn.match.players[1]?.posture,"prone");
});

test("D07 native bribe loop retries stock after an unsuccessful bribe",()=>{
 const plain=beginActivation(beginTurn({...s,bribes:[2,0],players:[{...a,skills:[]},{...b,posture:"prone"}]}),"a","foul");
 const script=[0,0,1];const r=replayDrefsanteFoul(plain,"b",()=>script.shift()!);
 assert.equal(r.turn.match.bribes?.[0],0);assert.equal(r.boundary.kind,"continue");assert.equal(r.turn.match.players[0]?.availability,undefined);
});


import {specialRetry} from "./drefsante-special-physical.js";
test("D07 Pro is consumed once across special checks and active Blood Lust is not rolled again",()=>{
 const t=beginActivation(beginTurn({...s,players:[{...a,skills:["Pro","Blood Lust"]},b]}),"a","move");
 const first=specialRetry(t,t.match.players[0]!,()=>0);
 assert.equal(first.retry,false);
 assert.equal(specialRetry(first.turn,first.turn.match.players[0]!,()=>{throw new Error("Pro already spent");}).retry,false);
 const active={...first.turn,activation:{...first.turn.activation!,bloodLustActive:true}};
 assert.equal(replayBloodLustRoll(active,()=>{throw new Error("Blood Lust already active");}),active);
});

import {replayDrefsanteActivationTraits} from "./drefsante-activation-traits.js";
test("D07 activation failure consumes actor but not team turn; Really Stupid checks neighbour",()=>{
 const board={...s,players:[{...a,skills:["ReallyStupid","Bombardier"]},b]};
 const start=beginActivation(beginTurn(board),"a","move");
 const gate=replayDrefsanteActivationTraits(start,false,pr=>{assert.equal(pr[0],.5);return 0});
 assert.equal(gate.ok,false);assert.equal(gate.turn.match.players[0]?.distracted,true);assert.equal(gate.turn.match.players[0]?.used,true);
 const r=replayDrefsanteBomb(beginTurn(board),"a",{x:8,y:7},()=>0);
 assert.equal(r.result,"activationFailed");assert.equal(r.boundary.kind,"continue");assert.equal(r.turn.activation,null);
});
test("D07 trait order is evaluated even after Bone Head failure and Blood Lust uses its own context",()=>{
 const t=beginActivation(beginTurn({...s,players:[{...a,skills:["BoneHead","ReallyStupid","Blood Lust"]},b]}),"a","move");let n=0;
 const r=replayDrefsanteActivationTraits(t,false,()=>{n++;return 0});
 assert.equal(n,3);assert.equal(r.ok,false);assert.equal(r.turn.activation?.bloodLustActive,true);assert.equal(r.turn.match.players[0]?.bloodLustActive,true);
 const rr=beginActivation(beginTurn({...s,rerolls:[1,0],players:[{...a,skills:["Blood Lust"]},b]}),"a","move");
 const dice=[0,1];const rolled=replayBloodLustRoll(rr,()=>dice.shift()!,facts());assert.equal(rolled.activation?.bloodLustActive,false);assert.equal(rolled.match.rerolls[0],0);
});
test("D07 Take Root allows stationary strike but prevents the movement action",()=>{
 const board={...s,players:[{...a,skills:["TakeRoot","Stab"]},b]};
 for(const [kind,moving] of [["block",false],["blitz",true]] as const){const r=replayDrefsanteActivationTraits(beginActivation(beginTurn(board),"a",kind),moving,()=>0);assert.equal(r.ok,!moving);assert.equal(r.turn.match.players[0]?.rooted,true);}
});
test("D07 bomb blast consumes neighbour rolls in native row order",()=>{
 const board={...s,players:[{...a,position:{x:4,y:8}},{...b,position:{x:5,y:6}}]};
 const script=[1,0,0];const r=replayDrefsanteBombExplosion(beginTurn(board),{x:5,y:7},()=>script.shift()!);
 assert.equal(r.turn.match.players[0]?.posture,"standing");assert.equal(r.turn.match.players[1]?.posture,"prone");assert.equal(r.boundary.kind,"continue");
});

import {hurt,specialRerollFacts} from "./drefsante-special-physical.js";
test("D07 casualty Regeneration, Decay and Apothecary consume the native resources",()=>{
 const victim={...b,skills:["Regeneration","Decay"]};
 const dice=[47,0,1];const r=hurt({...s,players:[a,victim],apothecaries:[0,1]},victim,"cas",()=>dice.shift()!);
 assert.equal(r.players[1]?.availability,"reserve");assert.deepEqual(r.apothecaries,[0,1]);assert.equal(dice.length,0);
 const normal={...b,skills:[]};const ap=[47,0];const q=hurt({...s,players:[a,normal],apothecaries:[0,1]},normal,"cas",()=>ap.shift()!);
 assert.equal(q.players[1]?.availability,"reserve");assert.deepEqual(q.apothecaries,[0,0]);assert.equal(ap.length,0);
 const bite={...b,skills:["Regeneration"]};const br=[47,0];const e=hurt({...s,players:[a,bite],apothecaries:[0,1]},bite,"cas",()=>br.shift()!,false,true);
 assert.equal(e.players[1]?.availability,"cas");assert.deepEqual(e.apothecaries,[0,1]);
});
test("D07 special reroll recomputes ball proximity for actual actor, and never spends opponent stock",()=>{
 const board={...s,rerolls:[1,1] as const,ball:{kind:"loose" as const,position:a.position!}};
 const t=beginTurn(board);assert.equal(specialRerollFacts(t.match,a).onBall,true);
 assert.equal(specialRetry(t,a,()=>{throw new Error("no Pro or Loner");},facts()).turn.match.rerolls[0],0);
 assert.equal(specialRetry(t,b,()=>0,{...facts(),onBall:true}).retry,false);
});
test("D07 mandatory bomb chain preserves ball through successive catch and rethrow",()=>{
 const board={...s,players:[{...a,skills:["Bombardier"]},{...b,position:{x:8,y:7}},{...a,id:"c",position:{x:11,y:7},skills:[]}]};
 const dice=[2,1,2,1,2];let t=beginTurn(board);
 for(const [id,x,next] of [["a",8,"b"],["b",11,"c"],["c",14,undefined]] as const){const r=replayDrefsanteBomb(t,id,{x,y:7},()=>dice.shift()!);t=r.turn;assert.equal(t.pendingBomb?.holderId,next);}
 assert.equal(dice.length,0);assert.deepEqual(t.match.ball,board.ball);
});

test("D07 Igor follows native casualty decision and eighth turn means end of either half",()=>{
 const victim={...b,skills:["Regeneration","Decay"]};const dice=[47,0,0,1];
 const r=hurt({...s,players:[a,victim],igor:[0,1],apothecaries:[0,1]},victim,"cas",()=>dice.shift()!);
 assert.equal(r.players[1]?.availability,"reserve");assert.deepEqual(r.igor,[0,0]);assert.deepEqual(r.apothecaries,[0,1]);
 const normal={...b,skills:[]};const ap=[32,0];const q=hurt({...s,turns:[7,8],players:[a,normal],apothecaries:[0,1]},normal,"cas",()=>ap.shift()!);
 assert.equal(q.players[1]?.availability,"reserve");assert.deepEqual(q.apothecaries,[0,0]);
});

import {settleDrefsanteBloodLustTurnover} from "./drefsante-bloodlust-physical.js";
test("D07 turnover removes only the selected unfed vampire while leaving the Thrall untouched",()=>{
 const vampire={...a,skills:["Blood Lust"],rosterType:"Vampire",bloodLustActive:true};
 const thrall={...b,side:0 as const,rosterType:"Thrall"};
 const c={...vampire,id:"c",position:{x:12,y:7}};
 const t=beginActivation(beginTurn({...s,players:[vampire,thrall,c]}),vampire.id,"move");
 const r=settleDrefsanteBloodLustTurnover(t,()=>{throw new Error("no ball bounce");});
 assert.equal(r.boundary.kind,"turnEnd");assert.equal(r.turn.match.players[0]?.availability,"reserve");
 assert.equal(r.turn.match.players[1]?.posture,"standing");assert.equal(r.turn.match.players[2]?.availability,undefined);
 assert.equal(r.turn.match.players[0]?.bloodLustActive,true);
});

test("D07 persistent casualty recording retains both Decay injuries and excludes healed rolls",()=>{
 const victim={...b,skills:["Decay","Regeneration"],casualtyDice:[41]};
 const dice=[47,0,0];const r=hurt({...s,recordCasualtyDetails:true,players:[a,victim]},victim,"cas",()=>dice.shift()!);
 assert.deepEqual(r.players[1]?.casualtyDice,[41,68,11]);assert.equal(r.players[1]?.availability,"cas");
 const dice2=[47,0,1];const healed=hurt({...s,recordCasualtyDetails:true,players:[a,victim]},victim,"cas",()=>dice2.shift()!);
 assert.deepEqual(healed.players[1]?.casualtyDice,[41]);assert.equal(healed.players[1]?.availability,"reserve");
});
