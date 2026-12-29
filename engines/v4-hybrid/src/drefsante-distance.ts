import type {Position} from "./state.js";
/** Utilities.getMinMovementToGoToCase, offsets 62–119;
 * hasAPlayerInTheDiagonal, offsets 0–127.
 * For worklist sorting, ballObstacle is omitted (native false).
 */
export function nativeMinMovement(from:Position,to:Position,occupied:(p:Position)=>boolean,checkDiagonal=true,ballObstacle?:Position):number{
 const dx=to.x-from.x,dy=to.y-from.y;
 const ax=Math.abs(dx),ay=Math.abs(dy);
 if(checkDiagonal&&ax===ay){
  for(let i=1;i<ax;i++){
   const p={x:from.x+i*Math.sign(dx),y:from.y+i*Math.sign(dy)};
   if(occupied(p)||(ballObstacle&&p.x===ballObstacle.x&&p.y===ballObstacle.y))return ax+1;
  }
 }
 return Math.max(ax,ay);
}
/** Utilities$1.compare compares only the integer distance. Stable ties retain input order. */
export function sortNativeWorklist<T>(items:readonly T[],position:(item:T)=>Position,origin:Position,occupied:(p:Position)=>boolean):T[]{
 return items.map(item=>({item,distance:nativeMinMovement(origin,position(item),occupied)}))
  .sort((a,b)=>a.distance-b.distance).map(e=>e.item);
}
