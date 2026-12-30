import {test} from "node:test";
import assert from "node:assert/strict";
import {beginTurn,beginActivation} from "./activation.js";
import type {MatchState,Player,Ball} from "./state.js";
import {tacticalContext} from "./drefsante-tactical-context.js";
const a:Player={id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false};
const b:Player={...a,id:"b",side:1,position:{x:8,y:7}};
const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players:[a,b],ball:{kind:"carried",playerId:"a"}};
test("D01 distinguishes possession relative to active side",()=>{
 for(const side of [0,1] as const)for(const [ball,expected] of [
  [{kind:"carried",playerId:"a"},side===0?"own":"opponent"],
  [{kind:"carried",playerId:"b"},side===1?"own":"opponent"],
  [{kind:"loose",position:{x:6,y:7}},"loose"],
  [{kind:"offPitch"},"offPitch"]
 ] as const){
  const t=beginTurn({...m,activeSide:side,ball:ball as Ball});
  assert.equal(tacticalContext(t).possession,expected);
  assert.equal(tacticalContext(t).continuation,null);
 }
});
test("D01 preserves existing activation independently of possession",()=>{
 const t=beginActivation(beginTurn(m),"a","blitz");
 const before=JSON.stringify(t);
 assert.deepEqual(tacticalContext(t),{possession:"own",continuation:t.activation});
 assert.equal(JSON.stringify(t),before);
});
