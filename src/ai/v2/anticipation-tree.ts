import type {Drive} from '../../match/drive.js';
import type {MatchContext,TacticalView} from '../paths.js';
import type {MacroAction} from './macro-actions.js';
import {projectContinuableAction,type ProjectedContinuation} from './match-projection.js';
import type {ProjectionLimits} from './projection-search.js';

type Projection=ReturnType<typeof projectContinuableAction>;
export type AnticipationOutcome=Projection['outcomes'][number]['result'];
export type LeafReason='horizon'|'terminal'|'unresolved'|'budget'|'no-actions';
export type Leaf=Readonly<{kind:'leaf';reason:LeafReason;mass:number;depth:number;outcome:AnticipationOutcome|null}>;
export type ChanceNode=Readonly<{kind:'chance';action:MacroAction;mass:number;depth:number;branches:readonly Readonly<{probability:number;node:DecisionNode|Leaf}>[];omittedMass:number;frontierOmittedMass:number;drawOmittedMass:number;pendingMass:number}>;
export type DecisionNode=Readonly<{kind:'decision';mass:number;depth:number;alternatives:readonly ChanceNode[];omittedActions:number}>;
export type TreeLimits=Readonly<{depth:number;nodes:number;replays:number;perAction:ProjectionLimits}>;
export type ContinuationActions=(view:TacticalView,depth:number,outcome:AnticipationOutcome,previous:MacroAction)=>readonly MacroAction[];
const EPS=1e-9;

export function buildAnticipationTree(source:Drive,match:MatchContext,actions:readonly MacroAction[],nextActions:ContinuationActions,limits:TreeLimits){
 for(const n of [limits.depth,limits.nodes,limits.replays,limits.perAction.replays,limits.perAction.drawsPerReplay,limits.perAction.frontier])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid anticipation limit');
 if(limits.depth>3)throw new RangeError('Experimental depth exceeds three');
 let nodes=0,replays=0;
 const leaf=(reason:LeafReason,mass:number,depth:number,outcome:AnticipationOutcome|null):Leaf=>Object.freeze({kind:'leaf',reason,mass,depth,outcome});
 function decision(project:ProjectedContinuation['project'],available:readonly MacroAction[],mass:number,depth:number,outcome:AnticipationOutcome|null):DecisionNode|Leaf{
  if(depth>=limits.depth)return leaf('horizon',mass,depth,outcome);
  if(nodes>=limits.nodes||replays>=limits.replays)return leaf('budget',mass,depth,outcome);
  if(!available.length)return leaf('no-actions',mass,depth,outcome);
  nodes++;
  const alternatives:ChanceNode[]=[];
  const ordered=[...available].sort((a,b)=>Number(b.kind==='end-turn')-Number(a.kind==='end-turn'));
  for(const action of ordered){
   if(nodes>=limits.nodes||replays>=limits.replays)break;
   const allowance=Math.min(limits.perAction.replays,limits.replays-replays);
   if(!allowance)break;
   nodes++;
   const p=project(action,{...limits.perAction,replays:allowance});
   replays+=p.replays;
   const total=p.outcomes.reduce((s,o)=>s+o.probability,0)+p.omittedMass;
   if(!Number.isFinite(total)||Math.abs(total-1)>EPS)throw new Error('Invalid projection mass');
   const branches: {probability:number;node:DecisionNode|Leaf}[]=[];
   for(const o of p.outcomes){
    const m=mass*o.probability,d=depth+1,r=o.result;
    let node:DecisionNode|Leaf;
    if(!r.settled)node=leaf('unresolved',m,d,r);
    else if(!r.continuation)node=leaf('terminal',m,d,r);
    else if(d>=limits.depth)node=leaf('horizon',m,d,r);
    else if(nodes>=limits.nodes||replays>=limits.replays)node=leaf('budget',m,d,r);
    else node=decision(r.continuation.project,nextActions({...r.continuation.view(),match:r.continuation.context()},d,r,action),m,d,r);
    branches.push(Object.freeze({probability:o.probability,node}));
   }
   alternatives.push(Object.freeze({kind:'chance',action,mass,depth,branches:Object.freeze(branches),omittedMass:mass*p.omittedMass,frontierOmittedMass:mass*p.frontierOmittedMass,drawOmittedMass:mass*p.drawOmittedMass,pendingMass:mass*p.pendingMass}));
  }
  return Object.freeze({kind:'decision',mass,depth,alternatives:Object.freeze(alternatives),omittedActions:ordered.length-alternatives.length});
 }
 const root=decision((action,budget)=>projectContinuableAction(source,action,budget,match),actions,1,0,null);
 return Object.freeze({root,usage:Object.freeze({expandedNodes:nodes,replays}),reference:source.tacticalView().side});
}
