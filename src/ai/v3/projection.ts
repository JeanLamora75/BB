import type {Drive} from '../../match/drive.js';
import {TurnClock} from '../../match/rules.js';
import type {MatchContext} from '../paths.js';
import {exploreProjection} from '../v2/projection-search.js';
import type {Activation} from './activations.js';
import {executeReferenceActivation,type ReactivePolicy} from './execution.js';
import {referencePolicyForMatch} from './reactive.js';

// Generic explorer requires finite safe integers. No tactical quota is allocated.
const unlimited=Number.MAX_SAFE_INTEGER;
type ProjectedOutcome=Readonly<{continuation:ReferenceContinuation|null;execution:ReturnType<typeof executeReferenceActivation>;view:ReturnType<Drive['tacticalView']>&{match:MatchContext};matchContext:MatchContext;settled:boolean;phase:TurnClock['phase'];active:TurnClock['active'];matchTerminal:boolean;scoreIncludesDriveTouchdown:boolean;rerolls:readonly number[];bribes:readonly number[]}>;
export function projectReferenceActivation(source:Drive,action:Activation,match:MatchContext,policy?:ReactivePolicy,capture=false,consume?:(result:ProjectedOutcome,probability:number)=>void){
 const original=structuredClone(match);
 if(original.turnsPerHalf===undefined)throw new Error('Projection requires explicit turn limit');
 const factory=()=>TurnClock.forProjection(original.half,source.side,original.turns,original.score,original.turnsPerHalf!);
 return exploreProjection<ProjectedOutcome>(source,(fork,clock)=>{
  if(!clock)throw new Error('Missing projection clock');
  const execution=executeReferenceActivation(fork,action,policy??referencePolicyForMatch(original));
  if(fork.turnover&&!fork.closed&&fork.scorer===null&&!fork.activation&&!fork.tacticalView().blocked)fork.endTurn();
  const view=fork.tacticalView();
  const matchContext:MatchContext={...original,half:clock.half,turns:clock.turns,score:clock.score};
  const settled=execution.reason!=='blocked'&&execution.reason!=='invalidated'&&view.activation===null&&(!view.blocked||view.scorer!==null||view.closed);
  const continuation=capture&&settled&&clock.phase==='turn'&&!view.closed&&view.scorer===null&&!view.blocked&&!view.turnover&&!view.bonus?captureReferenceContinuation(fork,matchContext,policy):null;
  return {continuation,execution,view:{...view,match:matchContext},matchContext,settled,phase:clock.phase,active:clock.active,matchTerminal:clock.phase==='finished',scoreIncludesDriveTouchdown:true,rerolls:[...fork.rerolls],bribes:[...fork.bribes]};
 },{replays:unlimited,drawsPerReplay:unlimited,frontier:unlimited},factory,!policy&&!capture?o=>JSON.stringify([o.execution,o.view,o.matchContext,o.settled,o.phase,o.active,o.matchTerminal,o.rerolls,o.bribes]):undefined,consume);
}

export type ReferenceContinuation=Readonly<{
 context:()=>MatchContext;
 view:()=>ReturnType<Drive['tacticalView']>;
 project:(action:Activation,consume?:(result:ProjectedOutcome,probability:number)=>void)=>ReturnType<typeof projectReferenceActivation>;
}>;
function captureReferenceContinuation(fork:Drive,match:MatchContext,policy?:ReactivePolicy):ReferenceContinuation{
 const snapshot=fork.forkForProjection(0),context=structuredClone(match);
 return Object.freeze({
  context:()=>structuredClone(context),
  view:()=>structuredClone(snapshot.tacticalView()),
  project:(action:Activation,consume?:(result:ProjectedOutcome,probability:number)=>void)=>projectReferenceActivation(snapshot,action,context,policy,false,consume)
 });
}
