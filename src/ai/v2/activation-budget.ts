import {COMPUTATION_KINDS,type ComputationBudget,type ComputationCounts} from './computation-budget.js';

// A rolling share, not a reservation for a particular player.
// Unused resources return to the turn when the activation scope closes.
export function activationAllowance(parent:ComputationBudget,eligibleActors:number,urgent=false):ComputationCounts{
 if(!Number.isSafeInteger(eligibleActors)||eligibleActors<0)throw new RangeError('Invalid eligible actor count');
 const remaining=Math.max(1,eligibleActors);
 return Object.freeze(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,Math.min(parent.remaining(k),Math.ceil(parent.remaining(k)/remaining)*(urgent?2:1))]))) as ComputationCounts;
}
