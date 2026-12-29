import { test } from "node:test";
import { strict as assert } from "node:assert";
import { assertState, type MatchState, type Player } from "./state.js";
import { prepareDrive } from "./drive.js";
import { kickoff } from "./kickoff.js";
import { openTurn, closeTurn } from "./turn-cycle.js";
import { beginActivation, finishActivation } from "./activation.js";
import { resolveMoveStep } from "./move-transition.js";
import { resolveMoveConsequences } from "./move-consequences.js";
const players: Player[] = ([0,1] as const).flatMap(side =>
  Array.from({length:11},(_,i)=>({id:side+":"+i,side,position:null,
    posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:false,availability:"reserve"})));
const initial:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],
  score:[0,0],rerolls:[2,2],players,ball:{kind:"offPitch"}};
function scenario(seed:number){
  const prepared=prepareDrive(initial,seed);
  const kick=kickoff(prepared.match,0,prepared.seed);
  const context=openTurn(kick.match);
  const p=context.turn.match.players.find(p=>p.side===0&&p.position?.x===3&&p.position.y===7)!;
  const turn=beginActivation(context.turn,p.id,"move");
  const move=resolveMoveStep(turn,{x:4,y:7},{seed:kick.seed,dodge:false,sureFeet:false,
    sureHands:false,teamRerolls:2,teamRerollUsed:false},()=>false);
  const result=resolveMoveConsequences(move);
  assert.equal(result.turnover,false);
  assert.equal(result.scoreCheck,null);
  const boundary=closeTurn({...context,turn:finishActivation(result.turn)},"voluntary");
  assert.equal(boundary.kind,"turn");
  if(boundary.kind!=="turn")throw new Error("expected next turn");
  assertState(boundary.context.turn.match);
  assert.deepEqual(boundary.context.turn.match.turns,[1,1]);
  return {kick,result,boundary};
}
test("autonomous kickoff and first activation are reproducible",()=>{
  assert.deepEqual(scenario(123),scenario(123));
  assert.deepEqual(initial.turns,[0,0]);
  assert.ok(initial.players.every(p=>p.position===null));
});
