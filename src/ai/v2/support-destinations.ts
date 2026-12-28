import {coords,neighbors} from '../../index.js';
import {blockPlan} from '../../match/block.js';
import {blockPlayers} from '../block-evaluation.js';
import {eligible,type TacticalView} from '../paths.js';
import {assessSupport} from './coordination.js';
import type {DestinationCandidate,DestinationSet} from './destinations.js';

export type SupportRole='improve-block'|'protect-carrier'|'clear-carrier-lane'|'mark-obstacle'|'local-overload';
export type BlockChange=Readonly<{attacker:number;target:number;before:number;after:number}>;
export type SupportDestination=Readonly<{candidate:DestinationCandidate;roles:readonly SupportRole[];blockChanges:readonly BlockChange[];protectionGain:number;clearedForwardCell:number|null;newMarks:readonly number[];lostMarks:readonly number[];overloadGain:number}>;
const signedDice=(p:ReturnType<typeof blockPlan>,side:TacticalView['side'])=>p.chooser===side?p.dice:-p.dice;
const distance=(a:number,b:number)=>{const [x,y]=coords(a),[u,v]=coords(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};

// Conditional final geometry only. Compare the same legal block pairs
// before and after the support move, without rolling dice or choosing actions.
export function classifySupportDestinations(view:TacticalView,set:DestinationSet):readonly SupportDestination[]{
 const base=blockPlayers(view),out:SupportDestination[]=[];
 const carrierId=view.ball.kind==='held'?view.ball.player:null;
 const carrier=view.players.find(p=>p.id===carrierId&&p.side===view.side&&p.status==='standing');
 const anchor=carrier?.cell??null;
 const protection=anchor!==null&&carrier?assessSupport(view,carrier.id,anchor):null;
 const enemies=view.players.filter(p=>p.side!==view.side&&p.status==='standing'&&p.cell!==null);
 const pairs=view.players.flatMap(p=>p.status==='standing'&&p.cell!==null&&eligible(view,p)?enemies.filter(q=>neighbors(p.cell!).includes(q.cell!)).map(q=>({attacker:p.id,target:q.id,before:signedDice(blockPlan(base,p.id,q.id),view.side)})):[]);
 for(const candidate of set.candidates){
  if(candidate.path.hasBall)continue;
  const actor=view.players.find(p=>p.id===candidate.player&&p.side===view.side);
  if(!actor||actor.cell===null)continue;
  const from=actor.cell,to=candidate.at;
  const projected:TacticalView={...view,players:view.players.map(p=>p.id===actor.id?{...p,cell:to,status:'standing' as const}:p)};
  const board=blockPlayers(projected);
  const changes:BlockChange[]=pairs.filter(p=>p.attacker!==actor.id).map(p=>Object.freeze({...p,after:signedDice(blockPlan(board,p.attacker,p.target),view.side)})).filter(p=>p.before!==p.after);
  const marks=(at:number,standing:boolean)=>enemies.filter(p=>standing&&neighbors(at).includes(p.cell!)).map(p=>p.id);
  const old=marks(from,actor.status==='standing'),next=marks(to,true);
  const newMarks=next.filter(id=>!old.includes(id)),lostMarks=old.filter(id=>!next.includes(id));
  const protectionGain=protection&&carrier&&anchor!==null?protection.exposedApproaches-assessSupport(projected,carrier.id,anchor).exposedApproaches:0;
  const forward=(at:number)=>anchor!==null&&neighbors(anchor).includes(at)&&Math.abs(coords(at)[0]-view.attackX)<Math.abs(coords(anchor)[0]-view.attackX);
  const clearedForwardCell=from!==to&&forward(from)&&!forward(to)?from:null;
  // Compare local standing balance at the same focal square, excluding
  // the mover from baseline if prone; no claim of legal assists.
  const overloadGain=anchor===null?0:Number(distance(to,anchor)<=2)-Number(actor.status==='standing'&&distance(from,anchor)<=2);
  const roles:SupportRole[]=[];
  if(changes.some(p=>p.after>p.before))roles.push('improve-block');
  if(protectionGain>0)roles.push('protect-carrier');
  if(clearedForwardCell!==null)roles.push('clear-carrier-lane');
  if(newMarks.length)roles.push('mark-obstacle');
  if(overloadGain>0)roles.push('local-overload');
  if(!roles.length&&!changes.length&&protectionGain===0&&!lostMarks.length&&overloadGain===0)continue;
  out.push(Object.freeze({candidate,roles:Object.freeze(roles),blockChanges:Object.freeze(changes),protectionGain,clearedForwardCell,newMarks:Object.freeze(newMarks),lostMarks:Object.freeze(lostMarks),overloadGain}));
 }
 return Object.freeze(out);
}
