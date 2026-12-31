import type {TurnState} from "./activation.js";
import {resolveActionBoundary} from "./action-boundary.js";
import type {Player,MatchState} from "./state.js";
import {distance} from "./move-checks.js";
import {replayLuglBallArrival} from "./ball-resolution.js";
import {hurt,patch,specialRetry,skill,nativeSpecialInjury} from "./drefsante-special-physical.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
import type {OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";
export function replayBloodLustRoll(t:TurnState,draw:SelectiveDraw,facts?:OrdinaryRerollFacts):TurnState{
 const a=t.activation,p=t.match.players.find(p=>p.id===a?.playerId);
 if(!a||!p||!skill(p,"BloodLust")||a.bloodLustRollDone||a.bloodLustActive)return t;
 let turn=t,failed=draw([1/6,5/6])===0;
 if(failed){const r=specialRetry(turn,p,draw,{onBall:false,nextBall:false,throwTeamMate:false,...facts,context:"bloodLust"});turn=r.turn;if(r.retry)failed=draw([1/6,5/6])===0;}
 return {...turn,match:patch(turn.match,p.id,{bloodLustActive:failed}),activation:{...a,bloodLustRollDone:true,bloodLustActive:failed}};
}
export function adjacentThralls(s:MatchState,p:Player):Player[]{
 if(!p.position)return [];
 return s.players.filter(q=>q.id!==p.id&&q.side===p.side&&q.position&&q.rosterType==="Thrall"&&distance(p.position!,q.position)===1);
}
/** Native physical dialog differs from the tactical movement-to-Thrall comparator.
 * Preserve the first admissible candidate on a tie; do not sort by posture. */
export function selectDrefsanteFeedVictim(s:MatchState,candidates:readonly Player[]):Player|undefined{
 const ball=s.ball.kind==="loose"?s.ball.position:s.ball.kind==="carried"?s.players.find(p=>p.id===(s.ball.kind==="carried"?s.ball.playerId:""))?.position:undefined;
 const carrier=(q:Player)=>s.ball.kind==="carried"&&s.ball.playerId===q.id;
 const nextBall=(q:Player)=>!!ball&&!!q.position&&distance(q.position,ball)===1;
 let best=candidates[0];
 for(const q of candidates.slice(1)){
  if(!best||carrier(q))continue;
  if(carrier(best)||nextBall(best)&&!nextBall(q)||!best.used&&q.used||(best.experience??0)>(q.experience??0))best=q;
 }
 return best;
}
export function replayBloodLustFeed(t:TurnState,playerId:string,draw:SelectiveDraw,rain=false,unfedTurnover=false){
 const p=t.match.players.find(p=>p.id===playerId);if(!p)throw new Error("Blood Lust actor missing");
 const victim=unfedTurnover?undefined:selectDrefsanteFeedVictim(t.match,adjacentThralls(t.match,p));let match=t.match;
 if(!victim){const r=settleDrefsanteBloodLustTurnover(t,draw,rain);return {...r,fed:false,victimId:undefined};}
 const carrierBite=!!victim&&match.ball.kind==="carried"&&match.ball.playerId===victim.id;
 if(victim){const total=draw(Array.from({length:11},(_,i)=>(6-Math.abs(5-i))/36))+2;match=hurt(match,victim,nativeSpecialInjury(victim,total),draw,rain,true);match=patch(patch(match,victim.id,{used:true}),p.id,{used:true});}
 match=patch(match,p.id,{bloodLustActive:false});
 const turn={...t,match,activation:t.activation?{...t.activation,bloodLustActive:false}:null};
 const boundary=resolveActionBoundary(turn,!victim||carrierBite);return {turn:boundary.turn,boundary,fed:!!victim,victimId:victim?.id};
}

/** Native setTurnOver penalizes the first hungry player found on the active team.
 * The native hunger flag survives this boundary; it is not a global sweep. */
export function settleDrefsanteBloodLustTurnover(t:TurnState,draw:SelectiveDraw,rain=false){
 let match=t.match;
 const p=match.players.find(q=>q.side===match.activeSide&&!!q.position&&(q.bloodLustActive||t.activation?.playerId===q.id&&t.activation.bloodLustActive));
 if(p?.position){
  const held=match.ball.kind==="carried"&&match.ball.playerId===p.id;
  match=patch(match,p.id,{position:null,availability:"reserve",used:true,bloodLustActive:true});
  if(held)match={...match,ball:replayLuglBallArrival(match,p.position,draw,rain,"bounce")};
 }
 const turn={...t,match,activation:t.activation?{...t.activation,bloodLustActive:false}:null};
 const boundary=resolveActionBoundary(turn,true);return {turn:boundary.turn,boundary};
}
