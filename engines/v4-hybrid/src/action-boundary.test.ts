import {test} from "node:test";
import {strict as assert} from "node:assert";
import {beginTurn,beginActivation} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import type {MatchState} from "./state.js";
const initial:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],players:[{id:"a",side:0,position:{x:5,y:7},posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false}],ball:{kind:"carried",playerId:"a"}};
test("ordinary action continues; turnover closes activation and resources",()=>{
 const t=beginActivation(beginTurn(initial),"a","move");
 assert.equal(resolveActionBoundary(t,false).kind,"continue");
 const r=resolveActionBoundary(t,true);
 assert.equal(r.kind,"turnEnd");
 assert.equal(r.turn.activation,null);
 assert.equal(r.turn.match.players[0]!.used,true);
 assert.equal(r.turn.resources.teamReroll,false);
 assert.equal(t.match.players[0]!.used,false);
 if(r.kind==="turnEnd")assert.equal(r.nextSide,1);
});
test("touchdown scores once and closes current activation",()=>{
 const t=beginActivation(beginTurn({...initial,players:initial.players.map(p=>({...p,position:{x:25,y:7}}))}),"a","move");
 const r=resolveActionBoundary(t,false);
 assert.equal(r.kind,"touchdown");
 assert.deepEqual(r.turn.match.score,[1,0]);
 assert.equal(r.turn.match.ball.kind,"offPitch");
 assert.equal(r.turn.match.players[0]!.used,true);
 assert.deepEqual(resolveActionBoundary(r.turn,false).turn.match.score,[1,0]);
});
test("last turn closes half or match",()=>{
 for(const half of [1,2] as const){
  const t=beginTurn({...initial,half,turns:[7,8]});
  assert.equal(resolveActionBoundary(t,true).kind,half===1?"halfEnd":"matchEnd");
 }
});
