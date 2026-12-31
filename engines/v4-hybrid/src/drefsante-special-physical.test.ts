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
