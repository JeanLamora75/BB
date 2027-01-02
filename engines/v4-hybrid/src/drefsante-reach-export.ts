import {calculateReachAlternatives} from "./reach.js";
/** Native getPossibleMoves representation; origin is a stationary entry, not an executable step. */
export function exportNativeReach(result:ReturnType<typeof calculateReachAlternatives>,width:number){
 const origin=result.origin.position;
 const entries=result.stationary?[{caseId:origin.y*width+origin.x,cost:1,probability:result.origin.probability,stationary:true}]:[];
 for(const [caseId,node] of result.bestPaths)
  entries.push({caseId,cost:node.steps,probability:node.probability,stationary:false});
 return entries.sort((a,b)=>a.caseId-b.caseId);
}
