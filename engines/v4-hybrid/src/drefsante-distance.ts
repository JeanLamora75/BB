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

/** Geometric lower bound only: a positive answer does not imply a legal path. */
export class NativeDistanceCache {
 private readonly occupied:Set<number>;
 private readonly ball:Position|undefined;
 private readonly distances=new Map<string,number>();
 constructor(private readonly match:import("./state.js").MatchState){
  this.occupied=new Set(match.players.flatMap(p=>p.position?[this.index(p.position)]:[]));
  const b=match.ball;
  this.ball=b.kind==="loose"?b.position:b.kind==="carried"?match.players.find(p=>p.id===b.playerId)?.position??undefined:undefined;
 }
 private index(p:Position):number{return p.y*this.match.width+p.x;}
 private valid(p:Position):boolean{return Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<this.match.width&&p.y>=0&&p.y<this.match.height;}
 distance(from:Position,to:Position,ballObstacle:boolean,checkDiagonal=true):number{
  if(!this.valid(from)||!this.valid(to))throw new Error("invalid distance square");
  if(from.x===to.x&&from.y===to.y)return 0;
  const key=JSON.stringify([this.index(from),this.index(to),ballObstacle,checkDiagonal]);
  let value=this.distances.get(key);
  if(value===undefined){
   value=nativeMinMovement(from,to,p=>this.occupied.has(this.index(p)),checkDiagonal,ballObstacle?this.ball:undefined);
   this.distances.set(key,value);
  }
  return value;
 }
 canReach(from:Position,to:Position,budget:number,ballObstacle:boolean,allowLeap=false):boolean{
  return this.valid(from)&&this.valid(to)&&this.distance(from,to,ballObstacle,!allowLeap)<=budget;
 }
 canPlayerReach(from:Position,to:Position,budget:number,ballObstacle:boolean):boolean{
  return budget>0&&this.canReach(from,to,budget,ballObstacle);
 }
}
const snapshotDistanceCaches=new WeakMap<import("./state.js").MatchState,NativeDistanceCache>();
export function nativeDistanceCache(match:import("./state.js").MatchState):NativeDistanceCache{
 let cache=snapshotDistanceCaches.get(match);
 if(!cache){cache=new NativeDistanceCache(match);snapshotDistanceCaches.set(match,cache);}
 return cache;
}
