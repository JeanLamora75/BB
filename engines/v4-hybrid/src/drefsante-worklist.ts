import type {Position} from "./state.js";
import {NativeHashSet} from "./drefsante-hash-order.js";
import {sortNativeWorklist} from "./drefsante-distance.js";
/** Pass mechanics only. Acceptance and termination signals belong to the caller. */
export function beginNativeWorklistPass(current:readonly Position[],index:(p:Position)=>number){
 const known=new Set<number>();
 const next=new NativeHashSet<Position>(index,undefined,current.length);
 const add=(p:Position)=>{const key=index(p);if(!known.has(key)){known.add(key);next.add(p);}};
 for(const p of current)add(p);
 let changed=false;
 return {
  current:[...current],
  addDestination(destination:Position){add(destination);},
  addNeighbours(neighbours:readonly Position[]){
   for(const p of neighbours)add(p);
  },
  markChanged(){changed=true;},
  finish(excluded:ReadonlySet<number>,origin:Position,occupied:(p:Position)=>boolean,distanceTo?:(p:Position)=>number){
   const remaining=next.values().filter(p=>!excluded.has(index(p)));
   return {destinations:sortNativeWorklist(remaining,p=>p,origin,occupied,distanceTo),continuePasses:changed};
  }
 };
}
