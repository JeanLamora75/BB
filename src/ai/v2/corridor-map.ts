import {CELLS,WIDTH,HEIGHT,coords,neighbors} from '../../index.js';
import {buildControlMap} from './control-map.js';
import type {TacticalMapInput} from './tactical-map.js';
import type {ReachMap} from './reach-map.js';

export type Lane='upper-wing'|'center'|'lower-wing';
export type CorridorCell=Readonly<{at:number;lane:Lane;depth:number;progress:number|null;empty:boolean;enemyZones:number;open:boolean;gap:boolean;connected:boolean;distanceFromAnchor:number|null;arrivals:readonly Readonly<{player:number;success:number}>[];unknown:readonly number[]}>;
export type LaneSummary=Readonly<{lane:Lane;openCells:number;connectedCells:number;furthestDepth:number|null;gaps:number}>;
export type CorridorMap=Readonly<{anchor:number|null;cells:readonly CorridorCell[];lanes:readonly LaneSummary[];reachAvailable:boolean;reachTruncated:boolean}>;
const lanes:readonly Lane[]=['upper-wing','center','lower-wing'];
const laneOf=(y:number):Lane=>y<4?'upper-wing':y>=HEIGHT-4?'lower-wing':'center';

// Fixed-board geometric connectivity, not a legal path or a scoring forecast.
// All directions are explored; occupied squares and enemy tackle zones stop
// the open-space flood. The anchor itself may be occupied or marked.
export function buildCorridorMap(view:TacticalMapInput,anchor:number|null,reach:ReachMap|null=null):CorridorMap {
 const control=buildControlMap(view,view.side===0?[reach,null]:[null,reach]);
 const enemy=view.side===0?1:0;
 const depth=(at:number)=>view.attackX===WIDTH-1?coords(at)[0]:WIDTH-1-coords(at)[0];
 const anchorDepth=anchor===null?null:depth(anchor);
 const open=(at:number)=>{const c=control.cells[at]!;return c.occupant===null&&c.influence[enemy].length===0;};
 const distances=new Map<number,number>();
 if(anchor!==null){
  distances.set(anchor,0);
  const queue=[anchor];
  for(let i=0;i<queue.length;i++){
   const at=queue[i]!;
   for(const to of neighbors(at)){
    if(distances.has(to)||!open(to))continue;
    distances.set(to,distances.get(at)!+1);queue.push(to);
   }
  }
 }
 const cells=Array.from({length:CELLS},(_,at):CorridorCell=>{
  const c=control.cells[at]!,d=depth(at),[,y]=coords(at);
  // An unoccupied unmarked square between enemy-influenced/occupied
  // squares on opposite lateral sides is a geometric gap candidate.
  const flanks=neighbors(at).filter(n=>depth(n)===d);
  const pressure=(n:number)=>{const q=control.cells[n]!;return q.influence[enemy].length>0||q.occupant!==null&&q.presence[enemy].includes(q.occupant);};
  const gap=open(at)&&flanks.some(n=>coords(n)[1]<y&&pressure(n))&&flanks.some(n=>coords(n)[1]>y&&pressure(n));
  return Object.freeze({at,lane:laneOf(y),depth:d,progress:anchorDepth===null?null:d-anchorDepth,empty:c.occupant===null,enemyZones:c.influence[enemy].length,open:open(at),gap,connected:distances.has(at),distanceFromAnchor:distances.get(at)??null,arrivals:c.arrivals[view.side],unknown:c.unknown[view.side]});
 });
 const summaries=lanes.map(lane=>{
  const local=cells.filter(c=>c.lane===lane),connected=local.filter(c=>c.open&&c.connected);
  return Object.freeze({lane,openCells:local.filter(c=>c.open).length,connectedCells:connected.length,furthestDepth:connected.length?Math.max(...connected.map(c=>c.depth)):null,gaps:local.filter(c=>c.gap).length});
 });
 return Object.freeze({anchor,cells:Object.freeze(cells),lanes:Object.freeze(summaries),reachAvailable:reach!==null,reachTruncated:reach?.truncated??false});
}
