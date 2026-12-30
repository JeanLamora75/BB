import {nativeMinMovement} from "./drefsante-distance.js";
import type {MatchState, Player, Position} from "./state.js";

/** D03: SquareSafety teammate neighbourhood and diagonal support.
 * The carrier is excluded even when its original square neighbours the candidate.
 * Standing and completed-activation counts are separate from total neighbours.
 */
export function nativeCarrierSupport(
 state: MatchState, carrier: Player, square: Position
): Readonly<{friendlyNeighbours:number; standingCorners:number; usedStandingCorners:number}> {
 let friendlyNeighbours=0, standingCorners=0, usedStandingCorners=0;
 for(const p of state.players){
  if(p.id===carrier.id || p.side!==carrier.side || p.position===null)continue;
  const dx=Math.abs(p.position.x-square.x),dy=Math.abs(p.position.y-square.y);
  if(Math.max(dx,dy)!==1)continue;
  friendlyNeighbours++;
  if(dx===1 && dy===1 && p.posture==="standing"){
   standingCorners++;
   if(p.used)usedStandingCorners++;
  }
 }
 return {friendlyNeighbours,standingCorners,usedStandingCorners};
}

/** Native distance metrics: minimum movement distance, then Euclidean
 * distance among opponents tied at that minimum. Native empty-set sentinels
 * are 26 and 99 respectively. The absolute-distance pass includes stunned
 * opponents, even when the minimum-distance pass excludes them.
 */
export function nativeCarrierOpponentDistance(
 state: MatchState, carrier: Player, square: Position, checkDiagonal: boolean
): Readonly<{opponentDistance:number; opponentDistanceIncludingStunned:number; absoluteOpponentDistanceIncludingStunned:number}> {
 const occupied=(q:Position)=>state.players.some(p=>p.position?.x===q.x&&p.position?.y===q.y);
 let opponentDistance=26, opponentDistanceIncludingStunned=26;
 const opponents=state.players.flatMap(p=>p.side!==carrier.side&&p.position!==null?
  [{p,position:p.position,distance:nativeMinMovement(square,p.position,occupied,checkDiagonal)}]:[]);
 for(const e of opponents){
  if(e.p.posture!=="stunned")opponentDistance=Math.min(opponentDistance,e.distance);
  opponentDistanceIncludingStunned=Math.min(opponentDistanceIncludingStunned,e.distance);
 }
 let absoluteOpponentDistanceIncludingStunned=99;
 for(const e of opponents){
  if(e.distance!==opponentDistanceIncludingStunned)continue;
  const dx=e.position.x-square.x,dy=e.position.y-square.y;
  absoluteOpponentDistanceIncludingStunned=Math.min(absoluteOpponentDistanceIncludingStunned,Math.sqrt(dx*dx+dy*dy));
 }
 return {opponentDistance,opponentDistanceIncludingStunned,absoluteOpponentDistanceIncludingStunned};
}
