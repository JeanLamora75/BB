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
export function generateDestinations(view:TacticalView,snapshot:Snapshot,ledger?:ComputationBudget,prioritizeBall=false):DestinationSet {
 const enemy=view.side===0?1:0;
 const candidates:DestinationCandidate[]=[];
 let unknownCells=0,truncated=false;
 const ball=view.ball;
 const holder=ball.kind==='held'?view.players.find(p=>p.id===ball.player):undefined;
 const anchor=holder?.cell??(ball.kind==='loose'?ball.cell:null);
 const distance=(a:number,b:number)=>{const [x,y]=coords(a),[u,v]=coords(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};
 const priority=(id:number)=>{const p=view.players.find(p=>p.id===id);return p?.cell!=null&&anchor!==null?distance(p.cell,anchor):Infinity;};
 const reaches=prioritizeBall?[...snapshot.own.players].sort((a,b)=>priority(a.player)-priority(b.player)||a.player-b.player):snapshot.own.players;
 const missionPass=ball.kind==='held'&&!!snapshot.missions?.length;
 // Reserve the first scan for carrier and assigned destinations, then revisit alternatives.
 outer: for(const phase of missionPass?['priority','alternatives']:['all'])for(const reach of reaches){
  const actor=view.players.find(p=>p.id===reach.player);
  if(!actor||actor.side!==view.side||actor.cell===null)continue;
  const origin=actor.cell;
  const held=view.ball.kind==='held'&&view.ball.player===actor.id;
  const mission=!held&&ball.kind==='held'?snapshot.missions?.find(m=>m.player===actor.id)?.targets:undefined;
  const cells=prioritizeBall||mission?.length?[...reach.cells].sort((a,b)=>{
    const target=held?null:anchor;
    const merit=(at:number)=>target===null?Math.abs(coords(at)[0]-view.attackX):distance(at,target);
    const missionPriority=(at:number)=>mission?.includes(at)?0:1;
    return missionPriority(a.at)-missionPriority(b.at)||(prioritizeBall?merit(a.at)-merit(b.at):0)||a.at-b.at;
   }):reach.cells;
   for(const c of cells){
   const preferred=held||!!mission?.includes(c.at);
   if(phase==='priority'&&!preferred||phase==='alternatives'&&held)continue;
   if(c.status==='unknown'&&!(phase==='alternatives'&&preferred))unknownCells++;
   if(c.status!=='reachable')continue;
   const assigned=!held&&!!mission?.includes(c.at);
   const best=assigned?c.paths.reduce<Path|undefined>((best,p)=>p.steps.length&&(!best||p.success>best.success||p.success===best.success&&p.spent<best.spent)?p:best,undefined):undefined;
   for(const path of c.paths){
    if(assigned&&phase==='priority'&&path!==best)continue;
    if(assigned&&phase==='alternatives'&&path===best)continue;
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
