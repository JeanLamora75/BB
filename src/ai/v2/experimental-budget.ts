import {ComputationBudget} from './computation-budget.js';
import type {OffensiveLimits} from './offensive-decision.js';
import type {DefensiveLimits} from './defensive-decision.js';
export type DecisionLimits=OffensiveLimits|DefensiveLimits;
export function reserveDecision<T extends DecisionLimits>(parent:ComputationBudget,limits:T){
 const scope=parent.child({paths:limits.regeneration.pathExpansions+limits.evaluation.pathExpansions,states:limits.regeneration.states+limits.evaluation.states,nodes:limits.tree.nodes,replays:limits.tree.replays});
 const paths=Math.min(scope.remaining('paths'),limits.regeneration.pathExpansions);
 const states=Math.min(scope.remaining('states'),limits.regeneration.states);
 const bounded={...limits,regeneration:{...limits.regeneration,pathExpansions:paths,states},evaluation:{...limits.evaluation,pathExpansions:Math.min(limits.evaluation.pathExpansions,scope.remaining('paths')-paths),states:Math.min(limits.evaluation.states,scope.remaining('states')-states)},tree:{...limits.tree,nodes:scope.remaining('nodes'),replays:scope.remaining('replays')}} as T;
 return {scope,limits:bounded};
}
export function chargeDecision(scope:ComputationBudget,detail:{tree:{usage:{expandedNodes:number;replays:number};regeneration:{states:number;pathExpansions:number}};evaluation:{usage:{states:number;pathExpansions:number}}}){
 const t=detail.tree,e=detail.evaluation.usage;
 for(const [k,n] of [['paths',t.regeneration.pathExpansions+e.pathExpansions],['states',t.regeneration.states+e.states],['nodes',t.usage.expandedNodes],['replays',t.usage.replays]] as const)if(!scope.take(k,n))throw new Error('Decision exceeded reserved allowance: '+k);
}
