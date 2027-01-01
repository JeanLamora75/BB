import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn} from "./activation.js";
import {projectLuglMacro,type MacroProjectionOptions} from "./lugl-macro-projection.js";
import type {MatchState,Player} from "./state.js";
const a:Player={id:"a",side:0,position:{x:10,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const e:Player={...a,id:"e",side:1,position:{x:11,y:7}};
const s:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],players:[a,e],ball:{kind:"carried",playerId:"e"}};
const facts=()=>({onBall:false,nextBall:true,context:"ordinary" as const,throwTeamMate:false});
const options:MacroProjectionOptions={facts,rushFacts:facts(),surf:false,follow:()=>true};
test("D08 native macro enumerates both optimal central pushes without changing LUGL default",()=>{
 for(const native of [true,false]){
  const action={kind:"block" as const,playerId:"a",targetId:"e",...(native?{nativeDefensePush:true as const}:{})};
  const r=projectLuglMacro(beginTurn(s),action,options,.01,512);
  const displaced=r.outcomes.filter(o=>o.state.turn.match.players[1]?.position?.x===12);
  assert.ok(displaced.length>0);
  assert.deepEqual([...new Set(displaced.map(o=>o.state.turn.match.players[1]?.position?.y))].sort(),native?[6,8]:[8]);
 }
});
