import type {CombatPolicy} from './combat-policy.js';
import type {Drive} from '../../match/drive.js';
import type {MatchContext,TacticalView} from '../paths.js';
import type {MacroAction} from './macro-actions.js';
import {projectContinuableAction,type ProjectedContinuation} from './match-projection.js';
import type {ProjectionLimits} from './projection-search.js';

type Projection=ReturnType<typeof projectContinuableAction>;
export type AnticipationOutcome=Projection['outcomes'][number]['result'];
export type LeafReason='horizon'|'terminal'|'unresolved'|'budget'|'no-actions';
export type Leaf=Readonly<{kind:'leaf';reason:LeafReason;mass:number;depth:number;outcome:AnticipationOutcome|null}>;
export type ChanceNode=Readonly<{kind:'chance';admission?:Projection['admission'];action:MacroAction;mass:number;depth:number;branches:readonly Readonly<{probability:number;node:DecisionNode|Leaf}>[];omittedMass:number;frontierOmittedMass:number;drawOmittedMass:number;pendingMass:number}>;
export type DecisionNode=Readonly<{kind:'decision';mass:number;depth:number;alternatives:readonly ChanceNode[];omittedActions:number;generationIncomplete?:boolean}>;
export type TreeLimits=Readonly<{depth:number;nodes:number;replays:number;draws?:number;perAction:ProjectionLimits;width?:number;continuations?:number;adaptive?:boolean;minContinuationProbability?:number}>;
export type CandidateBatch=Readonly<{actions:readonly MacroAction[];incomplete:boolean}>;
export type ContinuationActions=(view:TacticalView,depth:number,outcome:AnticipationOutcome,previous:MacroAction)=>readonly MacroAction[]|CandidateBatch;
const EPS=1e-9;
export function selectAnticipationActions(input:readonly MacroAction[],width:number){
 if(!Number.isSafeInteger(width)||width<0)throw new RangeError('Invalid width');
 const end=input.find(a=>a.kind==='end-turn');
 const remaining=input.filter(a=>a.kind!=='end-turn');
 const selected:MacroAction[]=end?[end]:[];
 const actors=new Set<number>(),families=new Set<string>();
 const family=(a:MacroAction)=>a.kind==='move'?(a.outcomes.includes('touchdown')?'touchdown':a.outcomes.includes('recover')?'recover':a.destination?.candidate.progress===undefined?'move':a.destination.candidate.progress>0?'advance':a.destination.candidate.progress<0?'retreat':'lateral'):a.kind;
 while(remaining.length&&selected.length-(end?1:0)<width){
  let i=remaining.findIndex(a=>family(a)==='touchdown');
  if(i<0)i=remaining.findIndex(a=>!actors.has(a.player)&&!families.has(family(a)));
  if(i<0)i=remaining.findIndex(a=>!families.has(family(a)));
  if(i<0)i=remaining.findIndex(a=>!actors.has(a.player));
  if(i<0)i=0;
  const a=remaining.splice(i,1)[0]!;selected.push(a);families.add(family(a));actors.add(a.player);
 }
 return selected;
}
function severity(r:AnticipationOutcome,reference:TacticalView['side']){
 const ball=r.view.ball;
 const holder=ball.kind==='held'?r.view.players.find(p=>p.id===ball.player):undefined;
 return !r.settled?4:r.view.scorer!==null&&r.view.scorer!==reference?4:holder&&holder.side!==reference?3:ball.kind==='loose'?2:!r.continuation?1:0;
}

// Only merge settled terminal leaves with identical evaluator inputs.
 // Continuations retain distinct regulatory snapshots and plan histories.
export function mergeTerminalOutcomes(outcomes:Projection['outcomes']){
 const merged: {probability:number;result:AnticipationOutcome}[]=[];
 const keys=new Map<string,number>();
 for(const o of outcomes){
  const r=o.result;
  if(!r.settled||r.continuation){merged.push({...o});continue;}
  const key=JSON.stringify([r.view,r.matchContext,r.phase,r.active,r.matchTerminal,r.scoreIncludesDriveTouchdown,r.rerolls,r.bribes,r.execution,r.events]);
  const i=keys.get(key);
  if(i===undefined){keys.set(key,merged.length);merged.push({...o});}
  else merged[i]!.probability+=o.probability;
 }
 return merged;
}
export function buildAnticipationTree(source:Drive,match:MatchContext,actions:readonly MacroAction[]|CandidateBatch,nextActions:ContinuationActions,limits:TreeLimits,policy?:CombatPolicy){
 for(const n of [limits.depth,limits.nodes,limits.replays,limits.draws??0,limits.perAction.replays,limits.perAction.drawsPerReplay,limits.perAction.frontier,limits.width??8,limits.continuations??8])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid anticipation limit');
 const threshold=limits.minContinuationProbability??0;
 if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw new RangeError('Invalid continuation probability');
 if(limits.depth>3)throw new RangeError('Experimental depth exceeds three');
 let nodes=0,replays=0,draws=0,continuationsSkipped=0,mergedOutcomes=0,combatBudgetRefusals=0;
 const reference=source.tacticalView().side;
 const leaf=(reason:LeafReason,mass:number,depth:number,outcome:AnticipationOutcome|null):Leaf=>Object.freeze({kind:'leaf',reason,mass,depth,outcome});
 function decision(project:ProjectedContinuation['project'],batch:readonly MacroAction[]|CandidateBatch,mass:number,depth:number,outcome:AnticipationOutcome|null,nodeCap:number,replayCap:number):DecisionNode|Leaf{
  const wrapped='actions' in batch;
  const available=wrapped?batch.actions:batch;
  const generationIncomplete=wrapped&&batch.incomplete;
  if(depth>=limits.depth)return leaf('horizon',mass,depth,outcome);
  if(nodes>=nodeCap||replays>=replayCap)return leaf('budget',mass,depth,outcome);
  if(!available.length)return leaf('no-actions',mass,depth,outcome);
  nodes++;
  const alternatives:ChanceNode[]=[];
  const width=limits.adaptive?Math.min(limits.width??8,Math.max(0,nodeCap-nodes-1),Math.max(0,replayCap-replays-1)):limits.width??8;
  const ordered=selectAnticipationActions(available,width);
  for(let i=0;i<ordered.length;i++){
   const action=ordered[i]!;
   const count=ordered.length-i;
   const localNodes=nodes+Math.ceil((nodeCap-nodes)/count);
   const localReplays=replays+Math.ceil((replayCap-replays)/count);
   if(nodes>=nodeCap||replays>=replayCap)break;
   if(localNodes<=nodes||localReplays<=replays)continue;
   const allowance=Math.min(limits.perAction.replays,localReplays-replays);
   if(!allowance)break;
   nodes++;
   const p=project(action,{...limits.perAction,replays:allowance,draws:Math.min(limits.perAction.draws??Number.MAX_SAFE_INTEGER,(limits.draws??Number.MAX_SAFE_INTEGER)-draws)});
   replays+=p.replays;draws+=p.draws;
   if(p.admission==='combat-budget-refused')combatBudgetRefusals++;
   const total=p.outcomes.reduce((s,o)=>s+o.probability,0)+p.omittedMass;
   if(!Number.isFinite(total)||Math.abs(total-1)>EPS)throw new Error('Invalid projection mass');
   const branches: {probability:number;node:DecisionNode|Leaf}[]=[];
   const merged=mergeTerminalOutcomes(p.outcomes);mergedOutcomes+=p.outcomes.length-merged.length;
   const ranked=merged.sort((a,b)=>severity(b.result,reference)-severity(a.result,reference)||b.probability-a.probability);
   const expandable=ranked.filter(o=>o.result.settled&&o.result.continuation&&o.probability>=threshold).slice(0,limits.continuations??8);
   let remainingBranches=expandable.length;
   for(const o of ranked){
    const m=mass*o.probability,d=depth+1,r=o.result;
    let node:DecisionNode|Leaf;
    if(!r.settled)node=leaf('unresolved',m,d,r);
    else if(!r.continuation)node=leaf('terminal',m,d,r);
    else if(d>=limits.depth||o.probability<threshold)node=leaf('horizon',m,d,r);
    else if(!expandable.includes(o)){continuationsSkipped++;node=leaf('budget',m,d,r);}
    else {
     const n=nodes+Math.floor((localNodes-nodes)/remainingBranches);
     const q=replays+Math.floor((localReplays-replays)/remainingBranches);
     remainingBranches--;
     if(nodes>=n||replays>=q){continuationsSkipped++;node=leaf('budget',m,d,r);}
     else node=decision(r.continuation.project,nextActions({...r.continuation.view(),match:r.continuation.context()},d,r,action),m,d,r,n,q);
    }
    branches.push(Object.freeze({probability:o.probability,node}));
   }
   alternatives.push(Object.freeze({kind:'chance',admission:p.admission,action,mass,depth,branches:Object.freeze(branches),omittedMass:mass*p.omittedMass,frontierOmittedMass:mass*p.frontierOmittedMass,drawOmittedMass:mass*p.drawOmittedMass,pendingMass:mass*p.pendingMass}));
  }
  return Object.freeze({kind:'decision',mass,depth,alternatives:Object.freeze(alternatives),omittedActions:available.length-alternatives.length,generationIncomplete});
 }
 const root=decision((action,budget)=>projectContinuableAction(source,action,budget,match,policy),actions,1,0,null,limits.nodes,limits.replays);
 return Object.freeze({root,usage:Object.freeze({expandedNodes:nodes,replays,draws,continuationsSkipped,mergedOutcomes,combatBudgetRefusals}),reference});
}
