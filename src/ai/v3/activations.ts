import {neighbors,coords} from '../../index.js';
import {blockPlan,type BlockPlan} from '../../match/block.js';
import {blockPlayers} from '../block-evaluation.js';
import {type TacticalView,type MoveStep} from '../paths.js';
import {generateLocalActions} from './local-actions.js';
import {buildDecisionReach,blitzApproach,type ReachMap} from './reach.js';

export type Activation=Readonly<
 {kind:'end-turn';reason:'choice'|'turnover'}|
 {kind:'move';actor:number;destination:number;steps:readonly MoveStep[];spent:number;success:number;hasBall:boolean}|
 {kind:'block'|'blitz';actor:number;target:number;destination:number;steps:readonly MoveStep[];spent:number;success:number;plan:BlockPlan}
>;
export function generateActivations(v:TacticalView,maps?:ReadonlyMap<number,ReachMap>){
 const local=generateLocalActions(v),actions:Activation[]=[];
 const board=blockPlayers(v);
 for(const a of local.actions){
  if(a.kind==='end-turn')actions.push(a);
  if(a.kind==='block'){
   const actor=board.find(p=>p.id===a.actor);
   if(actor?.cell!=null)actions.push({kind:'block',actor:a.actor,target:a.target,destination:actor.cell,steps:[],spent:0,success:1,plan:a.plan});
  }
 }
 if(local.diagnostics.phase!=='normal')return {actions,phase:local.diagnostics.phase,maps:new Map<number,ReachMap>()};
 const reach=maps??buildDecisionReach(v);
 for(const [actor,map] of [...reach].sort((a,b)=>a[0]-b[0])){
  for(const path of map.paths){
   if(path.steps.length)actions.push({kind:'move',actor,destination:path.destination,steps:path.steps,spent:path.spent,success:path.success,hasBall:path.hasBall});
   if(path.hasBall&&coords(path.destination)[0]===v.attackX)continue;
   for(const target of board){
    if(target.side===v.side||!target.standing||target.cell===null||!neighbors(path.destination).includes(target.cell))continue;
    const approach=blitzApproach(v,path,target.id);if(!approach)continue;
    const projected=board.map(p=>p.id===actor?{...p,cell:path.destination,standing:true,tackle:true}:p);
    const plan=blockPlan(projected,actor,target.id);
    actions.push({kind:'blitz',actor,target:target.id,destination:path.destination,steps:path.steps,spent:approach.cost,success:approach.success,plan});
   }
  }
 }
 return {actions,phase:local.diagnostics.phase,maps:reach};
}
