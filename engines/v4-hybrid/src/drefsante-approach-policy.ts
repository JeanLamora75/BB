import {nativeIsBetterThan} from "./drefsante-better-path.js";
import type {NativePathFacts} from "./drefsante-path-policy.js";
export type NativeApproachCandidate={path:NativePathFacts;acceptable:boolean;caseId:number;opposingZones:number};
// Utilities.getBestParcoursToPlayer, offsets 50–217.
// Caller supplies candidates in native iteration order; not a symmetric sort.
export function selectNativeApproach<T extends NativeApproachCandidate>(candidates:readonly T[]):T|undefined{
 let best:T|undefined;
 for(const candidate of candidates){
  if(!best){best=candidate;continue;}
  if(!candidate.acceptable)continue;
  if(nativeIsBetterThan(candidate.path,best.path)){best=candidate;continue;}
  if(nativeIsBetterThan(best.path,candidate.path))continue;
  if(candidate.opposingZones<best.opposingZones||candidate.caseId<best.caseId)best=candidate;
 }
 return best?.acceptable?best:undefined;
}
