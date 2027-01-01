import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import {replayDrefsanteThrowPlayer} from "./drefsante-throw-physical.js";
import {projectLuglMacro,type MacroProjectionOptions} from "./lugl-macro-projection.js";
import type {MatchState,Player} from "./state.js";
const a:Player={id:"a",side:0,position:{x:10,y:7},posture:"standing",ma:6,st:5,ag:3,av:8,skills:["ThrowTeamMate"],used:false};
const ammo:Player={...a,id:"ammo",position:{x:10,y:8},st:2,skills:["RightStuff"]};
const e:Player={...a,id:"e",side:1,position:{x:13,y:7},skills:[]};
const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,ammo,e],ball:{kind:"carried",playerId:"e"}};
const facts=()=>({onBall:false,nextBall:false,context:"ordinary" as const,throwTeamMate:true});
const options:MacroProjectionOptions={facts,rushFacts:facts(),surf:true,follow:()=>true};
const action={kind:"throwPlayer" as const,playerId:"a",ammoId:"ammo",target:{x:13,y:7},path:[]};
const script=(...choices:number[])=>{let i=0;return (pr:readonly number[])=>{const n=choices[i++];assert.ok(n!==undefined&&pr[n]!>0,"unexpected draw "+i+" "+JSON.stringify(pr));return n;};};
test("fumble drops teammate on original square; successful landing preserves the active turn",()=>{
 const r=replayDrefsanteThrowPlayer(beginTurn(s),action,options,script(0,5));
 assert.deepEqual(r.turn.match.players[1]?.position,ammo.position);assert.equal(r.turn.match.players[1]?.used,false);
 assert.equal(r.boundary?.kind,"continue");assert.equal(r.turn.resources.pass,false);assert.equal(r.turn.match.players[0]?.used,true);
});
test("successful throw always scatters three times even with natural six",()=>{
 const r=replayDrefsanteThrowPlayer(beginTurn(s),action,options,script(5,1,2,3,5));
 assert.deepEqual(r.turn.match.players[1]?.position,{x:16,y:7});assert.equal(r.turn.match.players[1]?.posture,"standing");
 assert.deepEqual(r.turn.match.ball,s.ball);assert.equal(r.boundary?.kind,"continue");
});
test("Always Hungry escape failure removes teammate with native death code",()=>{
 const r=replayDrefsanteThrowPlayer(beginTurn({...s,recordCasualtyDetails:true,players:[{...a,skills:["ThrowTeamMate","AlwaysHungry"]},ammo,e]}),action,options,script(0,0));
 assert.equal(r.turn.match.players[1]?.availability,"dead");assert.deepEqual(r.turn.match.players[1]?.casualtyDice,[60]);assert.equal(r.boundary?.kind,"continue");
});
test("collision knocks both players down and scatters once more",()=>{
 const screen:Player={...e,id:"screen",position:{x:14,y:7}};
 const r=replayDrefsanteThrowPlayer(beginTurn({...s,players:[a,ammo,e,screen]}),action,options,script(5,2,0,4,0,2,0));
 assert.equal(r.turn.match.players[3]?.posture,"prone");assert.equal(r.turn.match.players[1]?.posture,"prone");
 assert.deepEqual(r.turn.match.players[1]?.position,{x:15,y:7});assert.equal(r.boundary?.kind,"continue");
});
test("throw player macro is projected and consumes the shared pass action",()=>{
 const r=projectLuglMacro(beginTurn(s),action,options,.01,512);
 assert.ok(r.outcomes.length>0);assert.ok(r.outcomes.every(o=>!o.state.turn.resources.pass));
});
test("airborne ball is knocked loose when the thrown carrier collides with an opponent",()=>{
 const r=replayDrefsanteThrowPlayer(beginTurn({...s,ball:{kind:"carried",playerId:"ammo"}}),action,options,script(4,6,1,4,7,4,3,0,4));
 assert.deepEqual(r.turn.match.players[1]?.position,{x:13,y:6});
 assert.equal(r.turn.match.players[1]?.posture,"prone");
 assert.equal(r.turn.match.players[2]?.posture,"stunned");
 assert.deepEqual(r.turn.match.ball,{kind:"loose",position:{x:14,y:8}});
 assert.equal(r.boundary?.kind,"continue");
});
