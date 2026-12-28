import {coords,SKILLS} from '../../index.js';
import type {TacticalView} from '../paths.js';
import {macroContext,validMacroPath,type MacroAction,type MoveMacro} from './macro-actions.js';

export type ProgressRole='touchdown'|'recover'|'reliable-progress'|'ambitious-progress'|'lateral'|'retreat'|'hold'|'prepare-next-turn';
export function remainingCarrierTurns(distance:number,allowance:number):number|null{
 if(!Number.isSafeInteger(distance)||distance<0||!Number.isSafeInteger(allowance)||allowance<0)throw new RangeError('Invalid scoring horizon');
 return distance===0?0:allowance===0?null:Math.ceil(distance/allowance);
}
export type ProgressIntent=Readonly<{action:MoveMacro;roles:readonly ProgressRole[];originDistance:number;destinationDistance:number;progress:number;conditionalSuccess:number;futureTurnsLowerBound:number|null;futureTurnsAvailable:number|null;deadline:'scores-now'|'optimistically-feasible'|'carrier-too-slow'|'unknown';enemyZones:number|null;opponentCoverageIncomplete:boolean}>;
export function offensiveProgress(view:TacticalView,actions:readonly MacroAction[],reliableThreshold=.9){
 if(!Number.isFinite(reliableThreshold)||reliableThreshold<0||reliableThreshold>1)throw new RangeError('Invalid reliability threshold');
 const intents:ProgressIntent[]=[];
 const normal=macroContext(view)==='normal';
 const remaining=view.match?.turnsPerHalf===undefined?null:Math.max(0,view.match.turnsPerHalf-view.match.turns[view.side]);
 let rejected=0;
 if(normal)for(const action of actions){
  if(action.kind!=='move'||!action.path.hasBall)continue;
  const actor=view.players.find(p=>p.id===action.player&&p.side===view.side);
  if(!actor||actor.cell===null||action.player!==action.path.player||!validMacroPath(view,action.path)){rejected++;continue;}
  const originDistance=Math.abs(view.attackX-coords(actor.cell)[0]),destinationDistance=Math.abs(view.attackX-coords(action.path.destination)[0]);
  const progress=originDistance-destinationDistance;
  const roles:ProgressRole[]=[];
  if(destinationDistance===0)roles.push('touchdown');
  if(view.ball.kind==='loose')roles.push('recover');
  if(progress>0)roles.push(action.path.success>=reliableThreshold?'reliable-progress':'ambitious-progress');
  else if(progress<0)roles.push('retreat');
  else roles.push(actor.cell===action.path.destination?'hold':'lateral');
  if(destinationDistance>0)roles.push('prepare-next-turn');
  const profile=actor.player.profile;
  const lower=remainingCarrierTurns(destinationDistance,profile.ma+(profile.skills.includes(SKILLS.Sprint)?3:2));
  const deadline=destinationDistance===0?'scores-now':remaining===null||lower===null?'unknown':lower<=remaining?'optimistically-feasible':'carrier-too-slow';
  intents.push(Object.freeze({action,roles:Object.freeze(roles),originDistance,destinationDistance,progress,conditionalSuccess:action.path.success,futureTurnsLowerBound:lower,futureTurnsAvailable:remaining,deadline,enemyZones:action.destination?.carrier?.destinationZones??null,opponentCoverageIncomplete:action.destination?.carrier?.opponentCoverageIncomplete??true}));
 }
 // Preserve every structurally valid supplied carrier route. Labels are not scores.
 return Object.freeze({intents:Object.freeze(intents),diagnostics:Object.freeze({normal,rejected,searchTruncated:intents.some(i=>i.action.searchTruncated),futureTurnsAvailable:remaining,coverage:'supplied-actions-only' as const})});
}
