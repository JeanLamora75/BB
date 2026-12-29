import type {Drive} from '../../match/drive.js';
import {coords,neighbors,SKILLS} from '../../index.js';
import {HISTORICAL_PASS_CHART,historicalPassRange} from '../../match/pass.js';
import {eligible} from '../paths.js';
import {validStep} from '../v2/executor.js';
import {localPhase} from './local-actions.js';
import type {Activation} from './activations.js';

export type ReactivePolicy={
 retry(d:Drive):ReturnType<Drive['retryOptions']>[number];
 block(d:Drive):void;
 interception(d:Drive):number|null;
 bribe(d:Drive):boolean;
};
export type ExecutionResult=Readonly<{reason:'completed'|'invalidated'|'blocked'|'turnover'|'score'|'phase-change';steps:number}>;
export function executeReferenceActivation(d:Drive,a:Activation,policy:ReactivePolicy):ExecutionResult{
 const initial=d.tacticalView(),side=d.side,phase=localPhase(initial);
 let steps=0;
 const result=(reason:ExecutionResult['reason']):ExecutionResult=>({reason,steps});
 if(a.kind==='end-turn'){
  if(phase!==(a.reason==='turnover'?'turnover':'normal'))return result('invalidated');
  d.endTurn();d.assertConsistent();return result('phase-change');
 }
 if(phase!=='normal')return result('blocked');
 const actor=initial.players.find(p=>p.id===a.actor);
 if(!actor||!eligible(initial,actor)||a.kind!=='move'&&a.kind!=='block'&&initial.used.includes(a.kind))return result('invalidated');
 const terminalValid=(projected:boolean)=>{
  if(a.kind==='move')return true;
  const v=d.tacticalView(),p=v.players.find(p=>p.id===a.actor),q=v.players.find(p=>p.id===a.target);
  if(!p||!q||p.cell===null||q.cell===null||p.id===q.id)return false;
  const at=projected?a.destination:p.cell;
  const held=v.ball.kind==='held'&&v.ball.player===p.id;
  if(!projected&&p.status!=='standing'||held&&coords(at)[0]===v.attackX)return false;
  const adjacent=neighbors(at).includes(q.cell);
  if(a.kind==='block'||a.kind==='blitz'){
   if(q.side===p.side||q.status!=='standing'||!adjacent)return false;
   if(a.kind==='block')return p.status==='standing'&&a.steps.length===0&&at===p.cell;
   return (projected?a.spent-1:p.spent)<p.player.profile.ma+(p.player.profile.skills.includes(SKILLS.Sprint)?3:2);
  }
  if(!('targetCell' in a)||q.cell!==a.targetCell)return false;
  if(a.kind==='foul')return q.side!==p.side&&adjacent&&(q.status==='prone'||q.status==='stunned');
  if(q.side!==p.side||q.status!=='standing'||!projected&&!held)return false;
  if(a.kind==='handoff')return adjacent;
  const range=historicalPassRange(at,q.cell);
  return range!==null&&!(v.weather==='blizzard'&&(range==='long'||range==='bomb'));
 };
 if(!terminalValid(true))return result('invalidated');
 const path={player:a.actor,destination:a.destination,steps:a.steps,spent:a.spent,success:a.success,hasBall:a.kind==='move'&&a.hasBall};
 if(a.steps.length&&!validStep(d,path,a.steps[0]!))return result('invalidated');
 const settle=()=>{while(d.pending)d.resolveFailure(policy.retry(d));};
 const stopped=()=>d.scorer!==null||d.closed||d.turnover||d.side!==side||d.bonusActive||d.tacticalView().blocked;
 d.begin(a.actor,a.kind);
 let invalid=false;
 for(const step of a.steps){
  if(stopped())break;
  if(d.activation?.id!==a.actor||!validStep(d,path,step)){invalid=true;break;}
  if(step.kind==='stand')d.stand();else if(step.kind==='step')d.step(step.to);else d.leap(step.to);
  settle();steps++;
  if(!stopped()&&step.kind!=='stand'&&d.player(a.actor).cell!==step.to){invalid=true;break;}
 }
 if(!stopped()&&!invalid){
  if(d.activation?.id!==a.actor||d.player(a.actor).cell!==a.destination)invalid=true;
  else if(a.kind!=='move'){
   const target=d.player(a.target);
   if(target.cell===null||!terminalValid(false))invalid=true;
   else{
    if(a.kind==='block'||a.kind==='blitz'){d.startBlock(a.target);settle();if(d.blockPending){policy.block(d);settle();if(d.blockPending)throw new Error('Unresolved V3 block');}}
    else if(a.kind==='handoff'){d.handoff(a.target);settle();}
    else if(a.kind==='pass'){d.declarePass(target.cell,'historical-chart-v1',HISTORICAL_PASS_CHART.interceptionWidth);if(d.interceptionOptions.length)d.chooseInterception(side===0?1:0,policy.interception(d));settle();}
    else if(a.kind==='foul'){d.foul(a.target);if(d.foulPending!==null)d.resolveEjection(policy.bribe(d));settle();}
    steps++;
   }
  }
 }
 if(!stopped()&&d.activation?.id===a.actor)d.finishAction();
 d.assertConsistent();
 if(d.scorer!==null)return result('score');
 if(d.turnover)return result('turnover');
 if(d.closed||d.side!==side||d.bonusActive)return result('phase-change');
 if(d.tacticalView().blocked||d.activation)return result('blocked');
 return result(invalid?'invalidated':'completed');
}
