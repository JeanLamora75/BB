import type {Player,Position,MatchState} from "./state.js";
import {onPitch} from "./state.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import type {TurnState} from "./activation.js";
import type {NativeDecisionState,NativeDecisionStage} from "./drefsante-dispatch.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {ReachCache} from "./reach-cache.js";
import {distance} from "./move-checks.js";
import {nativeMinMovement} from "./drefsante-distance.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {nativeCarrierScoringProjection} from "./drefsante-carrier-stage.js";
/** Native getBestSquareSameDistanceOrCloserToDestination, after the
 * per-player candidate list is constructed. Threshold and path eligibility
 * are enforced at construction, not inferred from distance ranking. */
export type NativeLooseApproachCandidate=Readonly<{
 player:Player;node:ReachNode;distanceBefore:number;distanceAfter:number;minAxisDistance:number;
}>;
export function selectNativeLooseApproachCandidate(candidates:readonly NativeLooseApproachCandidate[],onlyAdjacent=false):NativeLooseApproachCandidate|undefined{
 let best:NativeLooseApproachCandidate|undefined;
 for(const c of candidates){
  if(onlyAdjacent&&c.distanceAfter!==1||c.distanceBefore<=c.distanceAfter)continue;
  if(!best||c.node.probability>best.node.probability||
    (Math.abs(c.node.probability-best.node.probability)<.001&&
      (c.distanceAfter<best.distanceAfter||
       c.distanceAfter===best.distanceAfter&&c.minAxisDistance<best.minAxisDistance)))best=c;
 }
 return best;
}

const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
const border=(s:MatchState,q:Position)=>q.x===0||q.y===0||q.x===s.width-1||q.y===s.height-1;
const index=(s:MatchState,q:Position)=>q.y*s.width+q.x;
const ballPosition=(s:MatchState)=>s.ball.kind==="loose"?s.ball.position:s.ball.kind==="carried"?s.players.find(p=>p.id===(s.ball.kind==="carried"?s.ball.playerId:""))?.position??undefined:undefined;
export type NativeLooseApproachOptions=Readonly<{blizzard?:boolean;opponentCanStillScore?:(t:TurnState)=>boolean;safeOwnCarrier?:(t:TurnState)=>boolean}>;
/** Native UtilitiesAI.isTeamCanStillScoreThisHalf calls the NOT_DONE
 * touchdown projection for each opponent, rejecting No Hands. */
export function nativeOpponentCanStillScore(t:TurnState):boolean{
 const s=t.match;
 return s.players.some(p=>{
  if(p.side===s.activeSide||!p.position||p.ma<=0||skill(p,"NoHands"))return false;
  const spent=p.posture==="prone"&&!skill(p,"JumpUp")?3:p.posture==="stunned"?p.ma+2:0;
  return nativeCarrierScoringProjection(s,{...p,posture:"standing",used:false},p.position,false,spent,2).canScoreBeforeEnd;
 });
}
/** D07 getSquaresSameDistanceOrCloserToDestination and native predicates
 * lambda$36/37. Keep original board and exclude actor/target occupant from
 * neighbour scans. Within four squares of the target the native matrix
 * additionally rejects destinations within two squares of an opposing
 * tackle-zone player. Native's fallback only applies to prone/border actors. */
export function collectNativeLooseApproachCandidates(t:TurnState,p:Player,target:Position,threshold:number,options:NativeLooseApproachOptions={},cache=new ReachCache()):NativeLooseApproachCandidate[]{
 const s=t.match;
 if(!p.position||p.used||p.posture==="stunned"||skill(p,"BallAndChain"))return [];
 const activation=t.activation?.playerId===p.id?t.activation:undefined;
 const spent=(activation?.movementSpent??0)+(p.posture==="prone"&&!skill(p,"JumpUp")?3:0);
 const snapshot:MatchState=p.posture==="prone"?{...s,players:s.players.map(o=>o.id===p.id?{...o,posture:"standing" as const}:o)}:s;
 const reach=cache.drefsante(snapshot,p.id,{spent,blizzard:options.blizzard,leapUsed:activation?.leapUsed});
 const nodes=new Map(reach.bestPaths);if(!nodes.has(index(s,p.position)))nodes.set(index(s,p.position),{position:p.position,steps:0,probability:1,previous:null});
 const excluded=new Set([p.id,...s.players.filter(o=>o.position&&distance(o.position,target)===0).map(o=>o.id)]);
 const before=distance(p.position,target);
 const basic=[...nodes.values()].filter(n=>n.probability>threshold&&!border(s,n.position)&&distance(n.position,target)<=before);
 const eligible=basic.filter(n=>
  !s.players.some(o=>o.position&&!excluded.has(o.id)&&distance(o.position,n.position)===1)&&
  (distance(n.position,target)>4||!s.players.some(o=>o.side!==p.side&&o.position&&hasNativeTackleZone(o)&&distance(o.position,n.position)<=2)));
 const retained=eligible.length||p.posture!=="prone"&&!border(s,p.position)?eligible:basic;
 return retained.sort((a,b)=>index(s,a.position)-index(s,b.position)).map(node=>({player:p,node,distanceBefore:before,distanceAfter:distance(node.position,target),minAxisDistance:Math.min(Math.abs(node.position.x-target.x),Math.abs(node.position.y-target.y))}));
}
export function selectNativeLooseApproach(t:TurnState,s:NativeDecisionState,threshold:number,options:NativeLooseApproachOptions={},cache=new ReachCache(),actors?:readonly Player[]):NativeLooseApproachCandidate|undefined{
 const board=t.match,target=ballPosition(board);
 if(s.action||!target||board.turns[0]===8&&board.turns[1]===8||!(options.opponentCanStillScore??nativeOpponentCanStillScore)(t))return undefined;
 if(!actors&&s.context.possession==="own"&&options.safeOwnCarrier?.(t))return undefined;
 const available=actors??board.players.filter(p=>p.side===board.activeSide&&!p.used&&s.exclusions.allows(p.id,"move"));
 const candidates=available.flatMap(p=>collectNativeLooseApproachCandidates(t,p,target,threshold,options,cache));
 return selectNativeLooseApproachCandidate(candidates);
}
function applyApproach(s:NativeDecisionState,c:NativeLooseApproachCandidate|undefined):NativeDecisionState{
 return c?{...s,action:{kind:"move",playerId:c.player.id,path:reconstructReachEdges(c.node)},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())}:s;
}
export function createNativeLooseApproachStage(options:NativeLooseApproachOptions={},cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,threshold:number):NativeDecisionState=>applyApproach(s,selectNativeLooseApproach(t,s,threshold,options,cache));
}
/** moveThoseCannotReachNothing examines geometric movement budgets, not
 * Reach probability, and returns after the first isolated actor even if
 * that actor cannot improve its position. */
export function createNativeUnreachablePlayersStage(options:NativeLooseApproachOptions={},cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  const board=t.match,ball=ballPosition(board);
  if(s.action||!ball||board.turns[0]===8&&board.turns[1]===8)return s;
  const occupied=(q:Position)=>board.players.some(p=>p.position&&distance(p.position,q)===0);
  for(const p of board.players){
   if(p.side!==board.activeSide||p.used||!p.position||p.posture==="stunned"||!s.exclusions.allows(p.id,"move"))continue;
   const budget=p.ma+(skill(p,"Sprint")?3:2)-(p.posture==="prone"&&!skill(p,"JumpUp")?3:0);
   const reach=(q:Position,diagonal:boolean)=>budget>0&&nativeMinMovement(p.position!,q,occupied,diagonal,ball)<=budget;
   if(reach(ball,true))continue;
   let canContact=false;
   for(const e of board.players)if(e.side!==p.side&&e.position){
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
     const q={x:e.position.x+dx,y:e.position.y+dy};
     if((dx||dy)&&onPitch(board,q)&&reach(q,false))canContact=true;
    }
   }
   if(!canContact)return applyApproach(s,selectNativeLooseApproach(t,s,.99,options,cache,[p]));
  }
  return s;
 };
}
