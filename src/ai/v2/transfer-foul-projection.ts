import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {macroContext,validMacroPath,type TerminalMacro} from './macro-actions.js';
import {executeMacro,terminalValid} from './macro-executor.js';
import {exploreProjection,type ProjectionLimits} from './projection-search.js';

type TransferFoulAction=Extract<TerminalMacro,{kind:'pass'|'handoff'|'foul'}>;
export function projectTransferFoul(source:Drive,action:TransferFoulAction,limits:ProjectionLimits,match?:MatchContext){
 const initial=source.tacticalView();
 if(!(['pass','handoff','foul'] as const).some(k=>k===action.kind)||macroContext(initial)!=='normal'||action.player!==action.path.player||!validMacroPath(initial,action.path,true)||initial.used.includes(action.kind)||!terminalValid(initial,action,true))throw new Error('Invalid transfer or foul projection candidate');
 return exploreProjection(source,fork=>{
  const context=match?structuredClone(match):undefined;
  const execution=executeMacro(fork,action,context);
  const view=fork.tacticalView();
  const settled=execution.reason!=='blocked'&&execution.reason!=='invalidated'&&view.activation===null&&(!view.blocked||view.scorer!==null||view.closed);
  const changes=view.players.flatMap(p=>{
   const before=initial.players.find(q=>q.id===p.id)!;
   return before.cell!==p.cell||before.status!==p.status?[Object.freeze({player:p.id,side:p.side,from:before.cell,to:p.cell,before:before.status,after:p.status})]:[];
  });
  const receiverHasBall=action.kind==='foul'?null:view.ball.kind==='held'&&view.ball.player===action.target;
  const possessionSide=view.ball.kind==='held'?view.players.find(p=>p.id===(view.ball.kind==='held'?view.ball.player:-1))?.side??null:null;
  return Object.freeze({execution:Object.freeze({...execution}),view,rerolls:Object.freeze([...fork.rerolls]),bribes:Object.freeze([...fork.bribes]),settled,events:fork.events(),matchContext:context??null,changes:Object.freeze(changes),receiverHasBall,possessionSide});
 },limits);
}
