import type {IndividualBudgetPool} from './individual-budget.js';
import {COMPUTATION_KINDS,ComputationBudget,type ComputationCounts} from './computation-budget.js';
import {reserveDecision,chargeDecision,forfeitUnreportedDecision} from './experimental-budget.js';
import {directFallbackMovement,tacticalFallback} from './experimental-fallback.js';
import type {CombatPolicyEvent} from './combat-policy.js';
import {experimentalCombatPolicy} from './experimental-combat-policy.js';
import type {Drive} from '../../match/drive.js';
import {eligible,type MatchContext} from '../paths.js';
import {macroContext,type MacroAction} from './macro-actions.js';
import {decideOffense,type OffensiveLimits} from './offensive-decision.js';
import {decideDefense,type DefensiveLimits} from './defensive-decision.js';
import {offensiveContext,observeOffense,type OffensiveMemory} from './offensive-context.js';
import {executeMacro} from './macro-executor.js';
import type {PlanProgress} from './collective-plan.js';

export type ExperimentalLimits=Readonly<{offense:OffensiveLimits;defense:DefensiveLimits;budget?:ComputationCounts;individualBudgetPercent?:number;fallback?:Partial<ComputationCounts>}>;
export type ExperimentalState=Readonly<{driveId:string;memory:OffensiveMemory|null;plans:readonly PlanProgress[]}>;
export function combatReplayAllowance(ledger:ComputationBudget,replays:number){
 const divisor=Math.max(1,replays);
 return {paths:Math.min(64,Math.floor(ledger.remaining('paths')/(2*divisor+1))),checks:Math.min(512,Math.floor(ledger.remaining('checks')/(2*divisor+1))),candidates:Math.min(512,Math.floor(ledger.remaining('candidates')/(2*divisor+1)))};
}
export function experimentalDecision(d:Drive,match:MatchContext,state:ExperimentalState,limits:ExperimentalLimits,parent?:ComputationBudget,combatCap?:{paths:number;checks:number;candidates:number},wallets?:IndividualBudgetPool){
 const view={...d.tacticalView(),match};
 const context=macroContext(view);
 if(context==='turnover')return {status:'selected' as const,action:{kind:'end-turn',reason:'turnover'} as MacroAction,state,detail:null};
 if(context!=='normal'||match.turnsPerHalf===undefined)return {status:'unsupported' as const,action:null,state,detail:null};
 if(!view.players.some(p=>eligible(view,p)))return {status:'selected' as const,action:{kind:'end-turn',reason:'choice'} as MacroAction,state,detail:null};
 const observation=offensiveContext(view,state.driveId).observation;
 const memory=observeOffense(state.memory,observation);
 const next=Object.freeze({...state,memory});
 const ledger=parent??(limits.budget?new ComputationBudget(limits.budget):null);
 // With only one state left, spend it on real-board recovery, not a tree
 // whose leaves cannot be evaluated. Preserve defer if no useful action exists.
 if(ledger&&ledger.remaining('states')<=1){
  const action=ledger.remaining('states')===1&&ledger.take('states')?directFallbackMovement(view,ledger,wallets):null;
  return {status:action?'selected' as const:'defer' as const,action,state:next,detail:null,fallbackUsed:action!==null,projectionEvents:Object.freeze({}),budget:ledger.snapshot()};
 }
 const replayCount=Math.max(1,limits.offense.tree.perAction.replays,limits.defense.tree.perAction.replays);
 // Reserve only the usable replay allowance, leaving integer rounding surplus for decision search.
 const continuation=ledger?.child({paths:combatCap?combatCap.paths*replayCount:Math.floor(ledger.remaining('paths')/2)});
 const push=ledger?.child({checks:combatCap?combatCap.checks*replayCount:Math.floor(ledger.remaining('checks')/2),candidates:combatCap?combatCap.candidates*replayCount:Math.floor(ledger.remaining('candidates')/2)});
 const projectionEvents:Partial<Record<CombatPolicyEvent,number>>={};
 const policy={...experimentalCombatPolicy,combatCap,continuationLedger:continuation,pushLedger:push,observe:(event:CombatPolicyEvent)=>{projectionEvents[event]=(projectionEvents[event]??0)+1;}};
 const requested=limits.fallback??{paths:256,states:1,candidates:64,checks:256};
 const fallback=ledger?.child(Object.fromEntries(COMPUTATION_KINDS.map(k=>[k,Math.min(k==='states'?Math.max(1,requested.states??0):(requested as Partial<ComputationCounts>)[k]??0,Math.ceil(ledger.remaining(k)/2))])));
 try{
  const run=<T extends OffensiveLimits|DefensiveLimits>(configured:T,decide:(bounded:T)=>ReturnType<typeof decideOffense>|ReturnType<typeof decideDefense>)=>{
   if(!ledger)return decide(configured);
   const reservation=reserveDecision(ledger,configured);
   try{
    const detail=decide(reservation.limits);
    if('tree' in detail&&detail.tree&&detail.evaluation)chargeDecision(reservation.scope,detail);
    return detail;
   }catch(error){forfeitUnreportedDecision(reservation.scope);throw error;}finally{reservation.scope.close();}
  };
  const detail=observation?run(limits.offense,l=>decideOffense(d,match,state.driveId,memory,l,state.plans,policy)):run(limits.defense,l=>decideDefense(d,match,l,state.plans,policy));
  const uncertainEnd=detail.action?.kind==='end-turn'&&'choice' in detail&&!detail.choice.certifiedWithinModel;
  // Return unused projection and reserved fallback capacity before the final bounded search.
  fallback?.close();continuation?.close();push?.close();
  const recovery=(!detail.action||uncertainEnd)&&ledger?ledger.child({...requested,paths:ledger.remaining('paths'),candidates:ledger.remaining('candidates'),checks:ledger.remaining('checks')}):null;
  const alternative=(()=>{try{return recovery?tacticalFallback(view,recovery,d.bribes):null;}finally{recovery?.close();}})();
  const action=alternative??detail.action;
  const observed='rootObservation' in detail&&detail.rootObservation?observeOffense(memory,detail.rootObservation):memory;
  return {status:action?'selected' as const:'defer' as const,action,state:Object.freeze({...next,memory:observed}),detail, fallbackUsed:alternative!==null,projectionEvents:Object.freeze({...projectionEvents}),budget:ledger?.snapshot()??null};
 }finally{fallback?.close();continuation?.close();push?.close();}
}
// One real action only; no automatic end-turn on defer or exception.
// Caller must refresh match context and replan after execution.
export function experimentalStep(d:Drive,match:MatchContext,state:ExperimentalState,limits:ExperimentalLimits,parent?:ComputationBudget,wallets?:IndividualBudgetPool){
 // Reserve actual execution before hypothetical branches can consume the turn budget.
 const ledger=parent??(limits.budget?new ComputationBudget(limits.budget):undefined);
 const combatCap=ledger?combatReplayAllowance(ledger,Math.max(limits.offense.tree.perAction.replays,limits.defense.tree.perAction.replays)):undefined;
 const executionScope=ledger&&combatCap?ledger.child(combatCap):undefined;
 try{
  const decision=experimentalDecision(d,match,state,limits,ledger,combatCap,wallets);
  if(!decision.action)return {...decision,execution:null};
  const executionEvents:Partial<Record<CombatPolicyEvent,number>>={};
  const execution=executeMacro(d,decision.action,match,{...experimentalCombatPolicy,continuationLedger:executionScope,pushLedger:executionScope,observe:event=>{executionEvents[event]=(executionEvents[event]??0)+1;}});
  return {...decision,execution,combatCap,executionEvents:Object.freeze({...executionEvents}),executionBudget:executionScope?.snapshot()??null};
 }finally{executionScope?.close();}
}
