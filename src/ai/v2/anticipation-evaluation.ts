import type {ComputationBudget} from './computation-budget.js';
import type {Side} from '../../index.js';
import {SearchBudget,type MatchContext} from '../paths.js';
import {SnapshotCache} from './snapshot-cache.js';
import {evaluateSportingState} from './sporting-evaluation.js';
import type {DecisionNode,ChanceNode,Leaf,AnticipationOutcome} from './anticipation-tree.js';

export type ValueInterval=Readonly<{lower:number;upper:number}>;
export type LeafEvaluationLimits=Readonly<{states:number;pathExpansions:number;perStatePaths:number}>;
export type EvaluatedChance=Readonly<{action:ChanceNode['action'];interval:ValueInterval;branches:readonly EvaluatedNode[];omittedProbability:number}>;
export type EvaluatedNode=Readonly<{interval:ValueInterval;alternatives:readonly EvaluatedChance[];reason:string;exact:boolean}>;
const EPS=1e-9;
export function weightedInterval(branches:readonly {probability:number;interval:ValueInterval}[],unknown:ValueInterval):ValueInterval{
 let mass=0,lower=0,upper=0;
 for(const b of branches){
  if(!Number.isFinite(b.probability)||b.probability<0||b.probability>1||!Number.isFinite(b.interval.lower)||!Number.isFinite(b.interval.upper)||b.interval.lower>b.interval.upper)throw new Error('Invalid branch interval');
  mass+=b.probability;lower+=b.probability*b.interval.lower;upper+=b.probability*b.interval.upper;
 }
 if(mass>1+EPS)throw new Error('Invalid probability mass');
 const missing=Math.max(0,1-mass);
 return Object.freeze({lower:lower+missing*unknown.lower,upper:upper+missing*unknown.upper});
}
// Same-turn horizon: at most one acquired TD, which terminates the drive.
// Otherwise the provisional evaluator has unchanged score and potential in [-1,1].
export function anticipationBounds(match:MatchContext,reference:Side):ValueInterval{
 if(!match.score.every(n=>Number.isSafeInteger(n)&&n>=0))throw new Error('Invalid initial score');
 const margin=match.score[reference]-match.score[reference===0?1:0];
 return Object.freeze({lower:margin-1,upper:margin+1});
}
// Exact serialized evaluator inputs, not a dynamic-state equivalence key.
export function anticipationEvaluationKey(o:AnticipationOutcome,reference:Side,pathAllowance:number){
 return JSON.stringify([reference,pathAllowance,o.view,o.bribes,o.rerolls,o.matchTerminal,o.scoreIncludesDriveTouchdown]);
}
export function evaluateAnticipation(root:DecisionNode|Leaf,match:MatchContext,reference:Side,limits:LeafEvaluationLimits,snapshots=new SnapshotCache(),ledger?:ComputationBudget){
 for(const n of Object.values(limits))if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid leaf evaluation budget');
 const bounds=anticipationBounds(match,reference);
 let states=0,paths=0,unknownLeaves=0,partialSnapshots=0,cacheHits=0,cacheMisses=0,savedExpansions=0;
 const cache=new Map<string,{node:EvaluatedNode;expansions:number}>();
 const node=(interval:ValueInterval,reason:string,alternatives:readonly EvaluatedChance[]=[]):EvaluatedNode=>Object.freeze({interval,reason,alternatives:Object.freeze(alternatives),exact:Math.abs(interval.upper-interval.lower)<=EPS});
 const unknown=(reason:string)=>{unknownLeaves++;return node(bounds,reason);};
 function evaluateLeaf(l:Leaf):EvaluatedNode{
  const o=l.outcome;
  if(!o?.settled||l.reason==='budget'||l.reason==='no-actions'||l.reason==='unresolved')return unknown(l.reason);
  const v=o.view,terminal=o.matchTerminal||v.closed||v.scorer!==null;
  const allowance=terminal?0:Math.min(limits.perStatePaths,limits.pathExpansions-paths);
  const key=anticipationEvaluationKey(o,reference,allowance);
  const hit=cache.get(key);
  if(hit){cacheHits++;savedExpansions+=hit.expansions;return hit.node;}
  if(states>=limits.states)return unknown('evaluation-budget');
  cacheMisses++;states++;
  const budget=new SearchBudget(allowance);
  const ball=v.ball,anchor=ball.kind==='held'?v.players.find(p=>p.id===ball.player)?.cell??null:ball.kind==='loose'?ball.cell:null;
  const snapshot=terminal?null:snapshots.snapshot(v,budget,anchor);
  paths+=budget.used;
  if(snapshot&&(snapshot.own.truncated||snapshot.threat.truncated)){partialSnapshots++;return unknown('partial-snapshot');}
  const e=evaluateSportingState(v,snapshot,{reference,matchTerminal:o.matchTerminal,scoreIncludesDriveTouchdown:o.scoreIncludesDriveTouchdown,bribes:[o.bribes[0]!,o.bribes[1]!]});
  if(e.value===null)return unknown('unknown-score');
  if(!Number.isFinite(e.value)||e.value<bounds.lower-EPS||e.value>bounds.upper+EPS)throw new Error('Value outside same-turn bounds');
  const evaluated=node(Object.freeze({lower:e.value,upper:e.value}),terminal?'terminal-score':'heuristic-horizon');
  if(!ledger||ledger.take('cacheEntries'))cache.set(key,{node:evaluated,expansions:budget.used});
  return evaluated;
 }
 function visit(n:DecisionNode|Leaf):EvaluatedNode{
  if(n.kind==='leaf')return evaluateLeaf(n);
  const alternatives=n.alternatives.map(a=>{
   const branches=a.branches.map(b=>visit(b.node));
   const supplied=a.branches.reduce((sum,b)=>sum+b.probability,0);
   if(Math.abs(supplied+a.omittedMass/a.mass-1)>EPS)throw new Error('Inconsistent chance mass');
   return Object.freeze({action:a.action,branches:Object.freeze(branches),interval:weightedInterval(a.branches.map((b,i)=>({probability:b.probability,interval:branches[i]!.interval})),bounds),omittedProbability:Math.max(0,1-supplied)});
  });
  if(!alternatives.length)return unknown('no-evaluated-alternatives');
  const lower=Math.max(...alternatives.map(a=>a.interval.lower));
  const partial=n.omittedActions>0||n.generationIncomplete===true;
  const upper=partial?bounds.upper:Math.max(...alternatives.map(a=>a.interval.upper));
  return node(Object.freeze({lower,upper}),partial?'partial-decision':'decision',alternatives);
 }
 return Object.freeze({root:visit(root),bounds,reference,calibrated:false,usage:Object.freeze({states,pathExpansions:paths,unknownLeaves,partialSnapshots,cacheHits,cacheMisses,savedExpansions,cacheEntries:cache.size,snapshotCache:snapshots.usage()})});
}
