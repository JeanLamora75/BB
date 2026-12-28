import {COMPUTATION_KINDS,type ComputationBudget,type ComputationCounts} from './computation-budget.js';

// A rolling share, not a reservation for a particular player.
// Unused resources return to the turn when the activation scope closes.
export function activationAllowance(parent:ComputationBudget,eligibleActors:number,urgent=false):ComputationCounts{
 if(!Number.isSafeInteger(eligibleActors)||eligibleActors<0)throw new RangeError('Invalid eligible actor count');
 const remaining=Math.max(1,eligibleActors);
 return Object.freeze(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,Math.min(parent.remaining(k),Math.ceil(parent.remaining(k)/remaining)*(urgent?2:1))]))) as ComputationCounts;
}

 // Small integer budgets need a minimum viable decision, without exceeding
 // the turn balance. The caller still returns all unused resources.
export function viableActivationAllowance(parent:ComputationBudget,eligibleActors:number,urgent=false):ComputationCounts{
 const share=activationAllowance(parent,eligibleActors,urgent);
 const minimum:Partial<ComputationCounts>={paths:24,candidates:8,checks:24,states:2,nodes:2,replays:2,draws:2,cacheEntries:1};
 return Object.freeze(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,Math.min(parent.remaining(k),Math.max(share[k],minimum[k]??0))]))) as ComputationCounts;
}
