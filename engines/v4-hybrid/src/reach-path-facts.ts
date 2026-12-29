import type {Position} from "./state.js";
import type {NativePathFacts} from "./drefsante-path-policy.js";

/** A path edge supplied by the rule layer. This module does not authorize
 * leaps or assign their movement cost or success probability.
 */
export type ReachPathEdge=Readonly<{
 destination:Position;
 kind:"move"|"leap";
 movementCost:number;
 probability:number;
}>;
export function reachPathFacts(edges:readonly ReachPathEdge[]):NativePathFacts{
 let sizeWithLeap=0,probability=1,containsLeap=false;
 for(const edge of edges){
  if(!Number.isSafeInteger(edge.movementCost)||edge.movementCost<=0)
   throw new Error("invalid path movement cost");
  if(!Number.isFinite(edge.probability)||edge.probability<0||edge.probability>1)
   throw new Error("invalid edge probability");
  sizeWithLeap+=edge.movementCost;
  probability*=edge.probability;
  containsLeap||=edge.kind==="leap";
 }
 return {sizeWithLeap,probability,containsLeap};
}
