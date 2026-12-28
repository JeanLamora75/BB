import type {Drive} from '../../match/drive.js';
import {TurnClock} from '../../match/rules.js';
import type {MatchContext} from '../paths.js';
import {macroContext,validMacroPath,type MacroAction} from './macro-actions.js';
import {executeMacro,terminalValid} from './macro-executor.js';
import {exploreProjection,type ProjectionLimits} from './projection-search.js';

export function projectMatchAction(source:Drive,action:MacroAction,limits:ProjectionLimits,match:MatchContext){
 const initial=source.tacticalView(),context=macroContext(initial);
 if(action.kind==='end-turn'){
  if(context!=='normal'&&context!=='turnover')throw new Error('Invalid projected end turn');
 }else if(context!=='normal'||action.player!==action.path.player||!validMacroPath(initial,action.path,action.kind!=='move')||(action.kind!=='move'&&((action.kind!=='block'&&initial.used.includes(action.kind))||!terminalValid(initial,action,true))))throw new Error('Invalid projected macro');
 const original=structuredClone(match);
 if(original.turnsPerHalf===undefined)throw new Error('Projection requires explicit turn limit');
 const factory=()=>TurnClock.forProjection(original.half,initial.side,original.turns,original.score,original.turnsPerHalf!);
 return exploreProjection(source,(fork,clock)=>{
  if(!clock)throw new Error('Missing projection clock');
  const execution=executeMacro(fork,action,structuredClone(original));
  // A turnover ends the active turn before the next decision.
  if(fork.turnover&&!fork.closed&&fork.scorer===null&&!fork.activation&&!fork.tacticalView().blocked)fork.endTurn();
  const view=fork.tacticalView();
  const matchContext:MatchContext={...original,half:clock.half,turns:clock.turns,score:clock.score};
  const settled=execution.reason!=='blocked'&&execution.reason!=='invalidated'&&view.activation===null&&(!view.blocked||view.scorer!==null||view.closed);
  return Object.freeze({execution:Object.freeze({...execution}),view:{...view,match:matchContext},matchContext,settled,phase:clock.phase,active:clock.active,matchTerminal:clock.phase==='finished',scoreIncludesDriveTouchdown:true,rerolls:Object.freeze([...fork.rerolls]),bribes:Object.freeze([...fork.bribes]),events:fork.events()});
 },limits,factory);
}
