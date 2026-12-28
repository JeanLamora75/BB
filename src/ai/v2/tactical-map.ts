import {CELLS,WIDTH,cell,coords,neighbors,type Side} from '../../index.js';
import type {TacticalView} from '../paths.js';

type Unit=TacticalView['players'][number];
export type TacticalMapInput=Readonly<{players:readonly Pick<Unit,'id'|'side'|'cell'|'status'>[];side:Side;attackX:number}>;
export type CellInfluence=Readonly<{at:number;occupant:number|null;zones:readonly [readonly number[],readonly number[]]}>;
export type PlayerRelations=Readonly<{player:number;adjacentAllies:readonly number[];adjacentEnemies:readonly number[];nearbyAllies:readonly number[];nearbyEnemies:readonly number[];markedBy:readonly number[]}>;
export type TacticalMap=Readonly<{cells:readonly CellInfluence[];relations:readonly PlayerRelations[];attackX:readonly [number,number]}>;

// Geometry only: no eligibility, legal assists, reach or blitz prediction.
export function orientCell(at:number,attackX:number):number {
 const [x,y]=coords(at);
 if(attackX!==0&&attackX!==WIDTH-1)throw new Error('Invalid attack direction');
 return cell(attackX===0?WIDTH-1-x:x,y);
}

export function buildTacticalMap(view:TacticalMapInput):TacticalMap {
 if(view.attackX!==0&&view.attackX!==WIDTH-1)throw new Error('Invalid attack direction');
 const players=view.players.filter(p=>p.cell!==null).sort((a,b)=>a.id-b.id);
 const cells=Array.from({length:CELLS},(_,at)=>({at,occupant:null as number|null,zones:[[],[]] as [number[],number[]]}));
 for(const p of players){
  const at=p.cell!;
  coords(at);
  const target=cells[at]!;
  if(target.occupant!==null)throw new Error('Duplicate pitch occupancy');
  target.occupant=p.id;
  if(p.status==='standing')for(const next of neighbors(at))cells[next]!.zones[p.side].push(p.id);
 }
 const relations=players.map(p=>{
  const [x,y]=coords(p.cell!);
  const near=players.filter(q=>{if(q.id===p.id)return false;const [u,v]=coords(q.cell!);return Math.max(Math.abs(x-u),Math.abs(y-v))<=2;});
  const adjacent=near.filter(q=>neighbors(p.cell!).includes(q.cell!));
  return Object.freeze({player:p.id,
   adjacentAllies:Object.freeze(adjacent.filter(q=>q.side===p.side).map(q=>q.id)),
   adjacentEnemies:Object.freeze(adjacent.filter(q=>q.side!==p.side).map(q=>q.id)),
   nearbyAllies:Object.freeze(near.filter(q=>q.side===p.side).map(q=>q.id)),
   nearbyEnemies:Object.freeze(near.filter(q=>q.side!==p.side).map(q=>q.id)),
   markedBy:Object.freeze([...cells[p.cell!]!.zones[p.side===0?1:0]])
  });
 });
 const attackX:readonly [number,number]=view.side===0?[view.attackX,WIDTH-1-view.attackX]:[WIDTH-1-view.attackX,view.attackX];
 return Object.freeze({cells:Object.freeze(cells.map(c=>Object.freeze({at:c.at,occupant:c.occupant,zones:Object.freeze([Object.freeze(c.zones[0]),Object.freeze(c.zones[1])] as const)}))),relations:Object.freeze(relations),attackX:Object.freeze(attackX)});
}
