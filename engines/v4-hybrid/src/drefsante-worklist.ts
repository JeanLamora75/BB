import type {Position} from "./state.js";
import {sortNativeWorklist} from "./drefsante-distance.js";
/** Pass mechanics only. Acceptance and termination signals belong to the caller. */
export function beginNativeWorklistPass(current:readonly Position[],index:(p:Position)=>number){
 const next=new Map(current.map(p=>[index(p),p]));
 let changed=false;
 return {
  current:[...current],
  addDestination(destination:Position){next.set(index(destination),destination);},
  addNeighbours(neighbours:readonly Position[]){
   for(const p of neighbours)next.set(index(p),p);
  },
  markChanged(){changed=true;},
  finish(excluded:ReadonlySet<number>,origin:Position,occupied:(p:Position)=>boolean){
   const remaining=[...next.values()].filter(p=>!excluded.has(index(p)));
   return {destinations:sortNativeWorklist(remaining,p=>p,origin,occupied),continuePasses:changed};
  }
 };
}
