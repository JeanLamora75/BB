import type {CombatPolicy} from './combat-policy.js';
import type {Drive} from '../../match/drive.js';
import {TurnClock} from '../../match/rules.js';
import type {MatchContext} from '../paths.js';
import {macroContext,validMacroPath,type MacroAction} from './macro-actions.js';
import {executeMacro,terminalValid} from './macro-executor.js';
import {exploreProjection,type ProjectionLimits} from './projection-search.js';

export function combatProjectionQualified(kind:MacroAction['kind'],cap:CombatPolicy['combatCap'],allowance:{paths:number;checks:number;candidates:number}):boolean{
 if(!cap||kind!=='block'&&kind!=='blitz')return true;
 return allowance.checks>=cap.checks&&allowance.candidates>=cap.candidates&&(kind!=='blitz'||allowance.paths>=cap.paths)&&cap.checks>0&&cap.candidates>0&&(kind!=='blitz'||cap.paths>0);
}
type ProjectedOutcome=Readonly<{combatBudgetQualified:boolean;continuation:ProjectedContinuation|null;execution:ReturnType<typeof executeMacro>;view:ReturnType<Drive['tacticalView']>&{match:MatchContext};matchContext:MatchContext;settled:boolean;phase:TurnClock['phase'];active:TurnClock['active'];matchTerminal:boolean;scoreIncludesDriveTouchdown:boolean;rerolls:readonly number[];bribes:readonly number[];events:ReturnType<Drive['events']>}>;
function projectMatchActionInternal(source:Drive,action:MacroAction,limits:ProjectionLimits,match:MatchContext,capture?: (fork:Drive,match:MatchContext,policy?:CombatPolicy)=>ProjectedContinuation,policy?:CombatPolicy):ReturnType<typeof exploreProjection<ProjectedOutcome>>&Readonly<{admission:'admitted'|'combat-budget-refused'}>{
 const initial=source.tacticalView(),context=macroContext(initial);
 if(action.kind==='end-turn'){
  if(context!=='normal'&&context!=='turnover')throw new Error('Invalid projected end turn');
 }else if(context!=='normal'||action.player!==action.path.player||!validMacroPath(initial,action.path,action.kind!=='move')||(action.kind!=='move'&&((action.kind!=='block'&&initial.used.includes(action.kind))||!terminalValid(initial,action,true))))throw new Error('Invalid projected macro');
 const original=structuredClone(match);
 if(original.turnsPerHalf===undefined)throw new Error('Projection requires explicit turn limit');
 const factory=()=>TurnClock.forProjection(original.half,initial.side,original.turns,original.score,original.turnsPerHalf!);
 // Freeze per-replay allowances before exploring any dice branch.
 const divisor=Math.max(1,limits.replays);
 const paths=Math.min(policy?.combatCap?.paths??64,Math.floor((policy?.continuationLedger?.remaining('paths')??0)/divisor));
 const checks=Math.min(policy?.combatCap?.checks??512,Math.floor((policy?.pushLedger?.remaining('checks')??0)/divisor));
 const candidates=Math.min(policy?.combatCap?.candidates??512,Math.floor((policy?.pushLedger?.remaining('candidates')??0)/divisor));
 for(const n of [limits.replays,limits.drawsPerReplay,limits.frontier,limits.draws??0])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid projection limit');
 // Reject underfunded combat before creating a projection fork or consuming a replay.
 if(!combatProjectionQualified(action.kind,policy?.combatCap,{paths,checks,candidates})){
  return Object.freeze({admission:'combat-budget-refused' as const,outcomes:Object.freeze([] as {probability:number;result:ProjectedOutcome}[]),replays:0,draws:0,completedMass:0,omittedMass:1,frontierOmittedMass:0,drawOmittedMass:0,pendingMass:1,complete:false});
 }
 const projected=exploreProjection<ProjectedOutcome>(source,(fork,clock)=>{
  if(!clock)throw new Error('Missing projection clock');
  const continuationScope=policy?.continuationLedger?.child({paths});
  const pushScope=policy?.pushLedger?.child({checks,candidates});
  const execution=(()=>{
   try{
    return executeMacro(fork,action,structuredClone(original),policy?{...policy,continuationLedger:continuationScope,pushLedger:pushScope}:undefined);
   }finally{pushScope?.close();continuationScope?.close();}
  })();
  // A turnover ends the active turn before the next decision.
  if(fork.turnover&&!fork.closed&&fork.scorer===null&&!fork.activation&&!fork.tacticalView().blocked)fork.endTurn();
  const view=fork.tacticalView();
  const matchContext:MatchContext={...original,half:clock.half,turns:clock.turns,score:clock.score};
  const combatBudgetQualified=combatProjectionQualified(action.kind,policy?.combatCap,{paths,checks,candidates});
  const settled=combatBudgetQualified&&execution.reason!=='blocked'&&execution.reason!=='invalidated'&&view.activation===null&&(!view.blocked||view.scorer!==null||view.closed);
  const continuation= capture&&settled&&clock.phase==='turn'&&clock.active===initial.side&&view.side===initial.side&&clock.half===original.half&&clock.turns[initial.side]===original.turns[initial.side]&&action.kind!=='end-turn'&&!view.turnover&&macroContext(view)==='normal'?capture(fork,matchContext,policy):null;
  return Object.freeze({combatBudgetQualified,continuation,execution:Object.freeze({...execution}),view:{...view,match:matchContext},matchContext,settled,phase:clock.phase,active:clock.active,matchTerminal:clock.phase==='finished',scoreIncludesDriveTouchdown:true,rerolls:Object.freeze([...fork.rerolls]),bribes:Object.freeze([...fork.bribes]),events:fork.events()});
 },limits,factory);
 return Object.freeze({...projected,admission:'admitted' as const});
}

/** Opaque continuation: no mutable Drive or scripted RNG escapes. */
export type ProjectedContinuation=Readonly<{
 context:()=>MatchContext;
 view:()=>ReturnType<Drive['tacticalView']>;
 project:(action:MacroAction,limits:ProjectionLimits)=>ReturnType<typeof projectMatchActionInternal>;
}>;
function captureContinuation(fork:Drive,match:MatchContext,policy?:CombatPolicy):ProjectedContinuation{
 const snapshot=fork.forkForProjection(0);
 const context=structuredClone(match);
 return Object.freeze({
  context:()=>structuredClone(context),
  view:()=>structuredClone(snapshot.tacticalView()),
  project:(action:MacroAction,limits:ProjectionLimits)=>projectMatchActionInternal(snapshot,action,limits,context,captureContinuation,policy)
 });
}
export function projectMatchAction(source:Drive,action:MacroAction,limits:ProjectionLimits,match:MatchContext,policy?:CombatPolicy){
 return projectMatchActionInternal(source,action,limits,match,undefined,policy);
}
export function projectContinuableAction(source:Drive,action:MacroAction,limits:ProjectionLimits,match:MatchContext,policy?:CombatPolicy){
 return projectMatchActionInternal(source,action,limits,match,captureContinuation,policy);
}
