import {eligible,findPaths,SearchBudget,type TacticalView} from './paths.js';
import {evaluatePath} from './evaluation.js';
import type {Decision} from './policy-a.js';

export const FALLBACK_CONFIG=Object.freeze({version:'fallback-v1',perPlayer:16,maxPlayers:16,maxDecisions:32,maxExpanded:8192});
export type FallbackReport={decision:Decision;expanded:number;examined:readonly number[]};
export function fallback(v:TacticalView,objectiveOnly=false):FallbackReport{
 const examined:number[]=[];let expanded=0;
 let decision:Decision={kind:'end',value:0};
 if(v.blocked||v.turnover||v.activation||v.closed)return {decision,expanded,examined};
 const units=v.players.filter(p=>eligible(v,p)).sort((a,b)=>a.id-b.id);
 if(units.length>FALLBACK_CONFIG.maxPlayers)throw Error('Effectif secours hors limite');
 for(const p of units){
  examined.push(p.id);
  const local=new SearchBudget(FALLBACK_CONFIG.perPlayer);
  const result=findPaths(v,p.id,local,true);
  expanded+=result.expanded;
  for(const path of result.paths){
   if(objectiveOnly&&(!path.hasBall||v.ball.kind!=='loose'||path.success<.5))continue;
   const value=evaluatePath(v,path).total;
   if(value>decision.value)decision={kind:'move',path,value};
  }
 }
 return {decision,expanded,examined};
}
