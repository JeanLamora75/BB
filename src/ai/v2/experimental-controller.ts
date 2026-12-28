import {experimentalCombatPolicy} from './experimental-combat-policy.js';
import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {macroContext,type MacroAction} from './macro-actions.js';
import {decideOffense,type OffensiveLimits} from './offensive-decision.js';
import {decideDefense,type DefensiveLimits} from './defensive-decision.js';
import {offensiveContext,observeOffense,type OffensiveMemory} from './offensive-context.js';
import {executeMacro} from './macro-executor.js';
import type {PlanProgress} from './collective-plan.js';

export type ExperimentalLimits=Readonly<{offense:OffensiveLimits;defense:DefensiveLimits}>;
export type ExperimentalState=Readonly<{driveId:string;memory:OffensiveMemory|null;plans:readonly PlanProgress[]}>;
export function experimentalDecision(d:Drive,match:MatchContext,state:ExperimentalState,limits:ExperimentalLimits){
 const view={...d.tacticalView(),match};
 const context=macroContext(view);
 if(context==='turnover')return {status:'selected' as const,action:{kind:'end-turn',reason:'turnover'} as MacroAction,state,detail:null};
 if(context!=='normal'||match.turnsPerHalf===undefined)return {status:'unsupported' as const,action:null,state,detail:null};
 const observation=offensiveContext(view,state.driveId).observation;
 const memory=observeOffense(state.memory,observation);
 const next=Object.freeze({...state,memory});
 const detail=observation?decideOffense(d,match,state.driveId,memory,limits.offense,state.plans,experimentalCombatPolicy):decideDefense(d,match,limits.defense,state.plans,experimentalCombatPolicy);
 return {status:detail.action?'selected' as const:'defer' as const,action:detail.action,state:next,detail};
}
// One real action only; no automatic end-turn on defer or exception.
// Caller must refresh match context and replan after execution.
export function experimentalStep(d:Drive,match:MatchContext,state:ExperimentalState,limits:ExperimentalLimits){
 const decision=experimentalDecision(d,match,state,limits);
 if(!decision.action)return {...decision,execution:null};
 const execution=executeMacro(d,decision.action,match,experimentalCombatPolicy);
 return {...decision,execution};
}
