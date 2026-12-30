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
