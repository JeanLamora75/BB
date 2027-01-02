import {distance} from "./move-checks.js";
import {onPitch,type MatchState,type Player,type Position,type Side} from "./state.js";

/** Native Utilities has separate opposing-neighbour buffers for the selected
 * and unselected team. Snapshot identity isolates real and projected boards. */
export class NativeNeighbourCache{
 private readonly buffers:[Map<number,readonly Player[]>,Map<number,readonly Player[]>]=[new Map(),new Map()];
 constructor(private readonly match:MatchState){}
 opposite(side:Side,position:Position):readonly Player[]{
  if(!onPitch(this.match,position))throw new Error("invalid neighbour square");
  const buffer=this.buffers[side],key=position.y*this.match.width+position.x;
  let players=buffer.get(key);
  if(!players){
   players=this.match.players.filter(p=>p.side!==side&&p.position!==null&&distance(p.position,position)===1)
    .sort((a,b)=>(a.position!.y*this.match.width+a.position!.x)-(b.position!.y*this.match.width+b.position!.x));
   buffer.set(key,players);
  }
  return players;
 }
 get counts():readonly [number,number]{return [this.buffers[0].size,this.buffers[1].size];}
 clear():void{this.buffers[0].clear();this.buffers[1].clear();}
}
const snapshots=new WeakMap<MatchState,NativeNeighbourCache>();
export function nativeNeighbourCache(match:MatchState):NativeNeighbourCache{
 let cache=snapshots.get(match);
 if(!cache){cache=new NativeNeighbourCache(match);snapshots.set(match,cache);}
 return cache;
}
export function clearNativeNeighbourBuffers(match:MatchState):void{snapshots.get(match)?.clear();}
