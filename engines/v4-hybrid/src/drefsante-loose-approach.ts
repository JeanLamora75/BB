import type {Player,Position} from "./state.js";
import type {ReachNode} from "./reach.js";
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
