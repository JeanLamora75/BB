import {neighbors} from '../../index.js';
import {blockPlan,type BlockPlan} from '../../match/block.js';
import {blockPlayers} from '../block-evaluation.js';
import {type TacticalView} from '../paths.js';
import {type ReachMap,type ReachPath} from './reach.js';
import {analyzeReferenceContext} from './context.js';
import {generateLocalActions} from './local-actions.js';

export type SupportPreparation=Readonly<{attacker:number;target:number;path:ReachPath;before:BlockPlan;after:BlockPlan}>;
const advantage=(plan:BlockPlan,side:TacticalView['side'])=>plan.chooser===side?plan.dice:-plan.dice;
// Enumerate one-player preparations; subsequent real actions trigger a fresh decision.
export function blockPreparations(v:TacticalView,maps:ReadonlyMap<number,ReachMap>):readonly SupportPreparation[]{
 const board=blockPlayers(v),out:SupportPreparation[]=[];
 for(const action of generateLocalActions(v).actions){
  if(action.kind!=='block')continue;
  const target=board.find(p=>p.id===action.target);
  if(!target||target.cell===null)continue;
  const adjacent=neighbors(target.cell);
  for(const [actor,map] of maps){
   if(actor===action.actor||v.ball.kind==='held'&&v.ball.player===actor)continue;
   for(const path of map.paths){
    if(!path.steps.length||path.hasBall||path.success<=.95||!adjacent.includes(path.destination))continue;
    const projected=board.map(p=>p.id===actor?{...p,cell:path.destination,standing:true,tackle:true}:p);
    const after=blockPlan(projected,action.actor,action.target);
    if(advantage(after,v.side)>advantage(action.plan,v.side))
     out.push({attacker:action.actor,target:action.target,path,before:action.plan,after});
   }
  }
 }
 return out.sort((a,b)=>advantage(b.after,v.side)-advantage(a.after,v.side)||b.path.success-a.path.success||a.path.spent-b.path.spent||a.attacker-b.attacker||a.target-b.target||a.path.player-b.path.player||a.path.destination-b.path.destination);
}
// Audited reference thresholds, advisory rather than hard candidate filters.
export function referenceRisk(v:TacticalView){
 const c=analyzeReferenceContext(v);
 const last=c.remaining!==null&&c.remaining<=1;
 return {touchdown:last ? .01 : v.teamRerollAvailable ? .5 : .6,pickup:.5,support:.95,
  emergencyCarrier:c.possession==='opponent'&&c.canThreatenScore?[.4,.3] as const:null,
  allowStall:!last&&c.margin!==null&&c.margin>=0};
}
