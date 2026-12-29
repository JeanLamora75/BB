import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {blockPlan,blockOutcome} from '../../match/block.js';
import {blockPlayers} from '../block-evaluation.js';
import {neighbors} from '../../index.js';
import {buildDecisionReach,blitzApproach,type ReachPath} from './reach.js';
import {distance} from './context.js';
import {validStep} from '../v2/executor.js';
import {referencePolicyForMatch} from './reactive.js';

export function playReferenceBonus(d:Drive,match:MatchContext){
 const side=d.side,policy=referencePolicyForMatch(match);
 let actions=0,expanded=0;
 while(d.bonusActive&&d.side===side&&!d.closed){
  const v=d.tacticalView();
  if(v.blocked||v.activation)throw new Error('V3 bonus unresolved phase');
  if(v.turnover){d.endTurn();break;}
  const target=v.ball.kind==='airborne'||v.ball.kind==='loose'?v.ball.cell:null;
  if(target===null)throw new Error('V3 bonus missing landing target');
  let best:ReachPath|null=null,value=0,attack:number|null=null;
  for(const map of buildDecisionReach(v).values()){
   expanded+=map.expanded;
   const actor=v.players.find(p=>p.id===map.player)!;
   if(actor.cell===null)continue;
   for(const path of map.paths){
    if(path.success!==1)continue;
    for(const q of v.players){
     if(q.side===side||q.status!=='standing'||q.cell===null||distance(q.cell,target)>2||!neighbors(path.destination).includes(q.cell))continue;
     const direct=path.steps.length===0&&actor.status==='standing';
     if(!direct&&blitzApproach(v,path,q.id)?.success!==1)continue;
     const plan=blockPlan(blockPlayers(v).map(p=>p.id===actor.id?{...p,cell:path.destination,standing:true,tackle:true}:p),actor.id,q.id);
     if(plan.chooser!==side)continue;
     const faces=[0,1,2,2,3,4] as const;
     const outcomes=faces.map(f=>blockOutcome(f,actor.player.profile.skills,q.player.profile.skills));
     const risk=(outcomes.filter(o=>o.attackerDown).length/6)**plan.dice;
     const knock=1-(1-outcomes.filter(o=>!o.attackerDown&&o.defenderDown).length/6)**plan.dice;
     const combat=3*knock-6*risk-path.spent*.01;
     if(combat>value){best=path;value=combat;attack=q.id;}
    }
    if(!path.steps.length)continue;
    const gain=distance(actor.cell,target)-distance(path.destination,target);
    if(gain<=0||distance(path.destination,target)>2)continue;
    const score=gain+Number(path.destination===target)*3-path.spent*.01;
    if(score>value){best=path;value=score;attack=null;}
   }
  }
  if(!best){d.endTurn();break;}
  const path={...best};
  d.begin(path.player,attack===null?'move':path.steps.length?'blitz':'block');
  for(const step of path.steps){
   if(!d.bonusActive||d.turnover||d.closed)break;
   if(!validStep(d,path,step))throw new Error('V3 bonus invalidated path');
   if(step.kind==='stand')d.stand();else if(step.kind==='step')d.step(step.to);else d.leap(step.to);
   while(d.pending)d.resolveFailure(policy.retry(d));
  }
  if(attack!==null&&d.bonusActive&&!d.turnover&&!d.closed&&d.activation){
   d.startBlock(attack);while(d.pending)d.resolveFailure(policy.retry(d));
   if(d.blockPending)policy.block(d);
   while(d.pending)d.resolveFailure(policy.retry(d));
   if(d.blockPending)throw new Error('V3 bonus unresolved block');
  }
  if(d.bonusActive&&!d.turnover&&!d.closed&&d.activation)d.finishAction();
  d.assertConsistent();actions++;
 }
 return {actions,expanded};
}
