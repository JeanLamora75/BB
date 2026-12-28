import type {ComputationBudget} from './computation-budget.js';
import {coords,type Side} from '../../index.js';
import type {Path,TacticalView} from '../paths.js';
import type {TacticalSnapshotSession} from './tactical-snapshot.js';

export type DestinationRole='touchdown'|'recover-ball'|'advance'|'lateral'|'retreat'|'stand'|'reposition';
export type DestinationCandidate=Readonly<{
 player:number;at:number;path:Path;roles:readonly DestinationRole[];
 progress:number;enemyZones:number;localBalance:number;
 source:'reach-map';searchTruncated:boolean;
}>;
export type DestinationSet=Readonly<{side:Side;candidates:readonly DestinationCandidate[];truncated:boolean;unknownCells:number}>;
type Snapshot=ReturnType<TacticalSnapshotSession['snapshot']>;

// Preserve full conditional paths and all directions. Roles describe
// geometry/possession, not utility, legality of a macro-action or a ranking.
export function generateDestinations(view:TacticalView,snapshot:Snapshot,ledger?:ComputationBudget):DestinationSet {
 const enemy=view.side===0?1:0;
 const candidates:DestinationCandidate[]=[];
 let unknownCells=0,truncated=false;
 outer: for(const reach of snapshot.own.players){
  const actor=view.players.find(p=>p.id===reach.player);
  if(!actor||actor.side!==view.side||actor.cell===null)continue;
  const origin=actor.cell;
  const held=view.ball.kind==='held'&&view.ball.player===actor.id;
  for(const c of reach.cells){
   if(c.status==='unknown')unknownCells++;
   if(c.status!=='reachable')continue;
   for(const path of c.paths){
    if(!path.steps.length)continue;
    if(ledger&&!ledger.take('checks')){truncated=true;break outer;}
    const at=path.destination,progress=(coords(at)[0]-coords(origin)[0])*(view.attackX===25?1:-1);
    const roles:DestinationRole[]=[];
    if(path.hasBall&&coords(at)[0]===view.attackX)roles.push('touchdown');
    if(!held&&path.hasBall&&view.ball.kind==='loose')roles.push('recover-ball');
    if(at===origin){if(path.steps.some(s=>s.kind==='stand'))roles.push('stand');else continue;}
    else{
     roles.push(progress>0?'advance':progress<0?'retreat':'lateral');
     if(!path.hasBall)roles.push('reposition');
    }
    const control=snapshot.control.cells[at]!;
    candidates.push(Object.freeze({player:actor.id,at,path,roles:Object.freeze(roles),progress,
     enemyZones:control.influence[enemy].length,localBalance:control.balance*(view.side===0?1:-1),
     source:'reach-map',searchTruncated:reach.exhausted}));
   }
  }
 }
 return Object.freeze({side:view.side,candidates:Object.freeze(candidates),truncated:truncated||snapshot.own.truncated,unknownCells});
}
