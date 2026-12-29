import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {buildDecisionReach,type ReachPath} from './reach.js';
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
  let best:ReachPath|null=null,value=0;
  for(const map of buildDecisionReach(v).values()){
   expanded+=map.expanded;
   const actor=v.players.find(p=>p.id===map.player)!;
   if(actor.cell===null)continue;
   for(const path of map.paths){
    if(!path.steps.length||path.success!==1)continue;
    const gain=distance(actor.cell,target)-distance(path.destination,target);
    if(gain<=0||distance(path.destination,target)>2)continue;
    const score=gain+Number(path.destination===target)*3-path.spent*.01;
    if(score>value){best=path;value=score;}
   }
  }
  if(!best){d.endTurn();break;}
  const path={...best};
  d.begin(path.player,'move');
  for(const step of path.steps){
   if(!d.bonusActive||d.turnover||d.closed)break;
   if(!validStep(d,path,step))throw new Error('V3 bonus invalidated path');
   if(step.kind==='stand')d.stand();else if(step.kind==='step')d.step(step.to);else d.leap(step.to);
   while(d.pending)d.resolveFailure(policy.retry(d));
  }
  if(d.bonusActive&&!d.turnover&&!d.closed&&d.activation)d.finishAction();
  d.assertConsistent();actions++;
 }
 return {actions,expanded};
}
