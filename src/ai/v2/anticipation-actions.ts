import type {Drive} from '../../match/drive.js';
import {SearchBudget,type MatchContext,type TacticalView} from '../paths.js';
import {TacticalSnapshotSession} from './tactical-snapshot.js';
import {buildDestinationPool} from './destination-pool.js';
import {buildMacroPool} from './macro-pool.js';
import {buildCollectiveDecision} from './collective-budget.js';
import type {CombatMacro} from './combat-macros.js';
import {macroContext,type MacroAction} from './macro-actions.js';
import {buildAnticipationTree,type TreeLimits} from './anticipation-tree.js';
import type {PlanProgress} from './collective-plan.js';

export type RegenerationLimits=Readonly<{pathExpansions:number;perStatePaths:number;states:number;destinations:number;macros:number;collective:NonNullable<Parameters<typeof buildCollectiveDecision>[5]>}>;
export function createAnticipationRegenerator(limits:RegenerationLimits){
 for(const n of [limits.pathExpansions,limits.perStatePaths,limits.states,limits.destinations,limits.macros,...Object.values(limits.collective)])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid regeneration limit');
 let states=0,paths=0,skipped=0;
 function regenerate(view:TacticalView,bribes?:readonly [number,number],plans:readonly PlanProgress[]=[]){
  const context=macroContext(view);
  const end:MacroAction={kind:'end-turn',reason:context==='turnover'?'turnover':'choice'};
  if(context!=='normal'||states>=limits.states){
   skipped++;
   return {actions:context==='normal'||context==='turnover'?[end]:[],collective:null,diagnostics:null};
  }
  states++;
  const budget=new SearchBudget(Math.min(limits.perStatePaths,limits.pathExpansions-paths));
  const ball=view.ball,anchor=ball.kind==='held'?view.players.find(p=>p.id===ball.player)?.cell??null:ball.kind==='loose'?ball.cell:null;
  const snapshot=new TacticalSnapshotSession(view,budget).snapshot(anchor);
  paths+=budget.used;
  const destinations=buildDestinationPool(view,snapshot,limits.destinations);
  const macros=buildMacroPool(view,destinations,limits.macros,bribes);
  const combat=macros.actions.filter((a):a is CombatMacro=>(a.kind==='block'||a.kind==='blitz')&&'plan' in a);
  const collective=buildCollectiveDecision(view,destinations.entries,combat,macros.actions,plans,limits.collective);
  const direct=collective.decision.direct;
  // Coordination is a candidate ordering hint, never a restriction on direct actions.
  const ordered=[...direct.filter(a=>a.kind==='end-turn'),...collective.decision.scoring,...collective.decision.coordinated.filter(c=>c.reservation.status==='clear'||c.reservation.status==='preempt').map(c=>c.action),...direct];
  return {actions:Object.freeze([...new Set(ordered)]),collective,diagnostics:Object.freeze({destinations:destinations.diagnostics,macros:macros.diagnostics})};
 }
 return Object.freeze({regenerate,usage:()=>Object.freeze({states,pathExpansions:paths,skipped})});
}
export function buildRegeneratedAnticipation(source:Drive,match:MatchContext,tree:TreeLimits,limits:RegenerationLimits){
 const generator=createAnticipationRegenerator(limits);
 const root=generator.regenerate({...source.tacticalView(),match},source.bribes);
 const result=buildAnticipationTree(source,match,root.actions,(view,_depth,outcome)=>generator.regenerate(view,[outcome.bribes[0]!,outcome.bribes[1]!]).actions,tree);
 return Object.freeze({...result,regeneration:generator.usage(),rootDiagnostics:root.diagnostics});
}
