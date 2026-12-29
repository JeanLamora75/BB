import type {Drive} from '../../match/drive.js';
import {TurnClock} from '../../match/rules.js';
import type {MatchContext} from '../paths.js';
import {exploreProjection} from '../v2/projection-search.js';
import type {Activation} from './activations.js';
import {executeReferenceActivation,type ReactivePolicy} from './execution.js';
import {referenceReactivePolicy} from './reactive.js';

// Generic explorer requires finite safe integers. No tactical quota is allocated.
const unlimited=Number.MAX_SAFE_INTEGER;
export function projectReferenceActivation(source:Drive,action:Activation,match:MatchContext,policy:ReactivePolicy=referenceReactivePolicy){
 const original=structuredClone(match);
 if(original.turnsPerHalf===undefined)throw new Error('Projection requires explicit turn limit');
 const factory=()=>TurnClock.forProjection(original.half,source.side,original.turns,original.score,original.turnsPerHalf!);
 return exploreProjection(source,(fork,clock)=>{
  if(!clock)throw new Error('Missing projection clock');
  const execution=executeReferenceActivation(fork,action,policy);
  if(fork.turnover&&!fork.closed&&fork.scorer===null&&!fork.activation&&!fork.tacticalView().blocked)fork.endTurn();
  const view=fork.tacticalView();
  const matchContext:MatchContext={...original,half:clock.half,turns:clock.turns,score:clock.score};
  const settled=execution.reason!=='blocked'&&execution.reason!=='invalidated'&&view.activation===null&&(!view.blocked||view.scorer!==null||view.closed);
  return {execution,view:{...view,match:matchContext},matchContext,settled,phase:clock.phase,active:clock.active,matchTerminal:clock.phase==='finished',scoreIncludesDriveTouchdown:true,rerolls:[...fork.rerolls],bribes:[...fork.bribes]};
 },{replays:unlimited,drawsPerReplay:unlimited,frontier:unlimited},factory);
}
