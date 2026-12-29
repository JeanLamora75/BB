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

import {coords,SKILLS} from '../../index.js';
import {eligible,type TacticalView} from '../paths.js';
// Geometric urgency only: an opportunity or threat, not a certified route.
export function sportingUrgency(view:TacticalView):boolean{
 const ball=view.ball;
 if(ball.kind!=='held')return false;
 const p=view.players.find(p=>p.id===ball.player);
 if(!p||p.cell===null||p.status!=='standing')return false;
 const own=p.side===view.side;
 if(own&&!eligible(view,p))return false;
 const goal=own?view.attackX:25-view.attackX;
 const profile=p.player.profile;
 return Math.abs(coords(p.cell)[0]-goal)<=profile.ma+(profile.skills.includes(SKILLS.Sprint)?3:2);
}

// Keep one tactical state per future eligible actor, whenever funded.
export function protectedActivationAllowance(parent:ComputationBudget,eligibleActors:number,urgent=false,retry=false):ComputationCounts{
 const share=viableActivationAllowance(parent,eligibleActors,urgent);
 const available=parent.remaining('states');
 const future=Math.min(Math.max(0,eligibleActors-1),Math.max(0,available-1));
 // A recovery attempt uses one real-board state, with a larger rolling
 // share of other resources, but cannot monopolize the turn.
 const recovery=retry?activationAllowance(parent,eligibleActors,true):share;
 return Object.freeze({...share,...Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,Math.max(share[k],recovery[k])])),states:Math.min(retry?1:share.states,available-future)});
}

// Reserve a minimum movement search for each future activation when affordable.
export function directRecoveryAllowance(parent:ComputationBudget,eligibleActors:number):Partial<ComputationCounts>{
 const future=Math.max(0,eligibleActors-1);
 const available=(k:'paths'|'checks'|'candidates',minimum:number)=>{
  const balance=parent.remaining(k);
  return Math.max(Math.ceil(balance/Math.max(1,eligibleActors)),balance-future*minimum);
 };
 return {states:1,paths:available('paths',12),checks:available('checks',12),candidates:available('candidates',1)};
}

// Fixed initial-turn entitlement, independent of previous consumption.
export function individualEntitlement(initial:ComputationCounts,actors:number,percent=60):ComputationCounts{
 if(!Number.isSafeInteger(actors)||actors<1||!Number.isSafeInteger(percent)||percent<0||percent>100)throw new RangeError('Invalid hybrid allocation');
 return Object.freeze(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,Math.floor(initial[k]*percent/100/actors)]))) as ComputationCounts;
}
export function hybridActivationAllowance(parent:ComputationBudget,entitlement:ComputationCounts,actors:number,urgent=false,retry=false):ComputationCounts{
 const share=protectedActivationAllowance(parent,actors,urgent,retry);
 return Object.freeze(Object.fromEntries(COMPUTATION_KINDS.map(k=>{
  const balance=parent.remaining(k),future=Math.max(0,actors-1)*entitlement[k];
  const cap=Math.max(0,balance-future);
  return [k,Math.min(cap,retry?(k==='states'?1:k==='paths'||k==='checks'||k==='candidates'?cap:0):Math.max(entitlement[k],share[k]))];
 }))) as ComputationCounts;
}
