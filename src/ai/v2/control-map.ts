import {coords,type Side} from '../../index.js';
import {buildTacticalMap,type TacticalMapInput} from './tactical-map.js';
import type {ReachMap} from './reach-map.js';

type Pair<T>=readonly [T,T];
export type Arrival=Readonly<{player:number;success:number}>;
export type ControlCell=Readonly<{at:number;occupant:number|null;control:'free'|'contested'|'side0'|'side1';presence:Pair<readonly number[]>;standing:Pair<readonly number[]>;influence:Pair<readonly number[]>;balance:number;arrivals:Pair<readonly Arrival[]>;unknown:Pair<readonly number[]>}>;
export type LocalBalance=Readonly<{player:number;allies:number;enemies:number;balance:number;isolated:boolean}>;
export type ControlMap=Readonly<{cells:readonly ControlCell[];players:readonly LocalBalance[];reachAvailable:Pair<boolean>;reachTruncated:Pair<boolean>}>;
const pair=<T>(a:T,b:T):Pair<T>=>Object.freeze([a,b] as const);

// Radius two is a geometric neighborhood, not a legal assist or a
// prediction of simultaneous arrivals. Reach inputs must match this board.
export function buildControlMap(view:TacticalMapInput,reach:Pair<ReachMap|null>=[null,null]):ControlMap {
 const geometry=buildTacticalMap(view);
 const units=view.players.filter(p=>p.cell!==null).sort((a,b)=>a.id-b.id);
 const cells=geometry.cells.map(c=>{
  const [x,y]=coords(c.at);
  const local=units.filter(p=>{const [u,v]=coords(p.cell!);return Math.max(Math.abs(x-u),Math.abs(y-v))<=2;});
  const ids=(side:Side,standing:boolean)=>Object.freeze(local.filter(p=>p.side===side&&(!standing||p.status==='standing')).map(p=>p.id));
  const presence=pair(ids(0,false),ids(1,false)),standing=pair(ids(0,true),ids(1,true));
  const arrivals=(side:Side)=>Object.freeze((reach[side]?.players??[]).flatMap(p=>{
   const r=p.cells[c.at];if(!r||r.status!=='reachable'||!r.paths.length)return [];
   return [Object.freeze({player:p.player,success:Math.max(...r.paths.map(path=>path.success))})];
  }).sort((a,b)=>a.player-b.player));
  const unknown=(side:Side)=>Object.freeze((reach[side]?.players??[]).filter(p=>p.cells[c.at]?.status==='unknown').map(p=>p.player).sort((a,b)=>a-b));
  const influence=c.zones;
  const control=influence[0].length?influence[1].length?'contested':'side0':influence[1].length?'side1':'free';
  return Object.freeze({at:c.at,occupant:c.occupant,control,presence,standing,influence,balance:standing[0].length-standing[1].length,arrivals:pair(arrivals(0),arrivals(1)),unknown:pair(unknown(0),unknown(1))} as const);
 });
 const players=units.map(p=>{
  const c=cells[p.cell!]!,other=p.side===0?1:0;
  const allies=c.standing[p.side].length-Number(p.status==='standing'),enemies=c.standing[other].length;
  return Object.freeze({player:p.id,allies,enemies,balance:allies+Number(p.status==='standing')-enemies,isolated:allies===0});
 });
 return Object.freeze({cells:Object.freeze(cells),players:Object.freeze(players),reachAvailable:pair(reach[0]!==null,reach[1]!==null),reachTruncated:pair(reach[0]?.truncated??false,reach[1]?.truncated??false)});
}
