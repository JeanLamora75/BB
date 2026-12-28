import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {macroContext,validMacroPath,type TerminalMacro} from './macro-actions.js';
import {executeMacro,terminalValid} from './macro-executor.js';
import {exploreProjection,type ProjectionLimits} from './projection-search.js';

type CombatAction=Extract<TerminalMacro,{kind:'block'|'blitz'}>;
export function projectCombat(source:Drive,action:CombatAction,limits:ProjectionLimits,match?:MatchContext){
 const initial=source.tacticalView();
 if((action.kind!=='block'&&action.kind!=='blitz')||macroContext(initial)!=='normal'||action.player!==action.path.player||!validMacroPath(initial,action.path,true)||(action.kind==='blitz'&&initial.used.includes('blitz'))||!terminalValid(initial,action,true))throw new Error('Invalid combat projection candidate');
 const context=match?structuredClone(match):undefined;
 return exploreProjection(source,fork=>{
  const execution=executeMacro(fork,action,context);
  const view=fork.tacticalView();
  const settled=execution.reason!=='blocked'&&execution.reason!=='invalidated'&&view.activation===null&&(!view.blocked||view.scorer!==null||view.closed);
  const changes=view.players.flatMap(p=>{
   const before=initial.players.find(q=>q.id===p.id)!;
   return before.cell!==p.cell||before.status!==p.status?[Object.freeze({player:p.id,side:p.side,from:before.cell,to:p.cell,before:before.status,after:p.status})]:[];
  });
  return Object.freeze({execution:Object.freeze({...execution}),view,rerolls:Object.freeze([...fork.rerolls]),bribes:Object.freeze([...fork.bribes]),settled,events:fork.events(),matchContext:context?structuredClone(context):null,changes:Object.freeze(changes)});
 },limits);
}
