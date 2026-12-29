import {assignTacticalMissions} from './tactical-missions.js';
import type {ComputationBudget} from './computation-budget.js';
import type {CombatPolicy} from './combat-policy.js';
import type {Drive} from '../../match/drive.js';
import {SearchBudget,type MatchContext,type TacticalView} from '../paths.js';
import {SnapshotCache} from './snapshot-cache.js';
import {TacticalSnapshotSession} from './tactical-snapshot.js';
import {buildDestinationPool} from './destination-pool.js';
import {buildMacroPool} from './macro-pool.js';
import {buildCollectiveDecision} from './collective-budget.js';
import type {TransferMacro} from './transfer-macros.js';
import type {DestinationEntry} from './macro-actions.js';
import type {CombatMacro} from './combat-macros.js';
import {macroContext,type MacroAction} from './macro-actions.js';
import {buildAnticipationTree,type TreeLimits} from './anticipation-tree.js';
import {recordCollectiveTask,conditionMet,type PlanProgress} from './collective-plan.js';

export type RegenerationLimits=Readonly<{ledger?:ComputationBudget;orientMissions?:boolean;pathExpansions:number;perStatePaths:number;states:number;destinations:number;macros:number;collective:NonNullable<Parameters<typeof buildCollectiveDecision>[5]>}>;
export type CandidateEnrichment=(view:TacticalView,actions:readonly MacroAction[],entries:readonly DestinationEntry[],combat:readonly CombatMacro[],transfers:readonly TransferMacro[],snapshot:ReturnType<TacticalSnapshotSession['snapshot']>)=>Readonly<{preferred:readonly MacroAction[];plans:readonly PlanProgress[];incomplete:boolean}>;
// Preserve existing progress before newly generated alternatives with the same ID.
export function mergeAnticipationPlans(existing:readonly PlanProgress[],generated:readonly PlanProgress[]){
 const unique=new Map<string,PlanProgress>();
 for(const p of [...existing,...generated])if(!unique.has(p.plan.id))unique.set(p.plan.id,p);
 return Object.freeze([...unique.values()]);
}
export function createAnticipationRegenerator(limits:RegenerationLimits,enrich?:CandidateEnrichment,snapshots=new SnapshotCache()){
 for(const n of [limits.pathExpansions,limits.perStatePaths,limits.states,limits.destinations,limits.macros,...Object.values(limits.collective)])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid regeneration limit');
 let states=0,paths=0,skipped=0;
 function regenerate(view:TacticalView,bribes?:readonly [number,number],plans:readonly PlanProgress[]=[]){
  const context=macroContext(view);
  const end:MacroAction={kind:'end-turn',reason:context==='turnover'?'turnover':'choice'};
  if(context!=='normal'||states>=limits.states){
   skipped++;
   return {actions:context==='normal'||context==='turnover'?[end]:[],collective:null,diagnostics:null,incomplete:context==='normal'};
  }
  states++;
  const budget=new SearchBudget(Math.min(limits.perStatePaths,limits.pathExpansions-paths));
  const ball=view.ball,anchor=ball.kind==='held'?view.players.find(p=>p.id===ball.player)?.cell??null:ball.kind==='loose'?ball.cell:null;
  // Keep the majority of checks available for action generation and validation.
  const missionScope=limits.orientMissions?limits.ledger?.child({checks:Math.floor(limits.ledger.remaining('checks')/8)}):undefined;
  const missions=(()=>{try{return limits.orientMissions?assignTacticalMissions(view,missionScope):undefined;}finally{missionScope?.close();}})();
  const snapshot=snapshots.snapshot(view,budget,anchor,missions);
  paths+=budget.used;
  const destinationScope=limits.ledger?.child({candidates:Math.floor(limits.ledger.remaining('candidates')/3),checks:Math.floor(limits.ledger.remaining('checks')/3)});
  const destinations=(()=>{try{return buildDestinationPool(view,snapshot,limits.destinations,destinationScope);}finally{destinationScope?.close();}})();
  const macros=buildMacroPool(view,destinations,limits.macros,bribes,limits.macros,limits.ledger);
  const combat=macros.actions.filter((a):a is CombatMacro=>(a.kind==='block'||a.kind==='blitz')&&'plan' in a);
  const transfers=macros.actions.filter((a):a is TransferMacro=>(a.kind==='pass'||a.kind==='handoff')&&'receiverZones' in a);
  const extra=enrich?.(view,macros.actions,destinations.entries,combat,transfers,snapshot);
  const collective=buildCollectiveDecision(view,destinations.entries,combat,macros.actions,mergeAnticipationPlans(plans,extra?.plans??[]),limits.collective,limits.ledger);
  const direct=collective.decision.direct;
  // Coordination is a candidate ordering hint, never a restriction on direct actions.
  const ordered=[...direct.filter(a=>a.kind==='end-turn'),...collective.decision.scoring,...(extra?.preferred.filter(a=>direct.includes(a))??[]),...collective.decision.coordinated.filter(c=>c.reservation.status==='clear'||c.reservation.status==='preempt').map(c=>c.action),...direct];
  return {actions:Object.freeze([...new Set(ordered)]),collective,incomplete:!!extra?.incomplete||collective.decision.omitted>0||collective.diagnostics.entriesOmitted>0||collective.diagnostics.combatOmitted>0||collective.diagnostics.activeOmitted>0||collective.diagnostics.openingOmitted>0||collective.diagnostics.offenseOmitted>0||collective.diagnostics.defenseOmitted>0||collective.diagnostics.defenseTruncated||macros.diagnostics.searchTruncated||macros.diagnostics.destinationSelectionTruncated||macros.diagnostics.generationTruncated||macros.diagnostics.selectionTruncated||macros.diagnostics.unknownCells>0||macros.diagnostics.rejected>0,diagnostics:Object.freeze({destinations:destinations.diagnostics,macros:macros.diagnostics})};
 }
 return Object.freeze({regenerate,usage:()=>Object.freeze({states,pathExpansions:paths,skipped,snapshotCache:snapshots.usage()})});
}
export function buildRegeneratedAnticipation(source:Drive,match:MatchContext,tree:TreeLimits,limits:RegenerationLimits,enrich?:CandidateEnrichment,active:readonly PlanProgress[]=[],snapshots=new SnapshotCache(),policy?:CombatPolicy){
 const generator=createAnticipationRegenerator(limits,enrich,snapshots);
 // Each generated action object belongs to one decision; retain only immutable plan alternatives.
 const associations=new WeakMap<MacroAction,readonly {plan:PlanProgress;task:string}[]>();
 function remember(result:ReturnType<typeof generator.regenerate>){
  const c=result.collective?.decision;
  if(c)for(const a of result.actions){
   const links=c.coordinated.filter(x=>x.action===a&&x.reservation.status==='clear').flatMap(x=>{
    const p=c.registry.plans.find(p=>p.plan.id===x.plan);
    return p?[{plan:p,task:x.task}]:[];
   });
   associations.set(a,links);
  }
  return {actions:result.actions,incomplete:result.incomplete};
 }
 const root=generator.regenerate({...source.tacticalView(),match},source.bribes,active);
 const result=buildAnticipationTree(source,match,remember(root),(view,_depth,outcome,previous)=>{
  const plans:PlanProgress[]=[];
  for(const link of associations.get(previous)??[]){
   const spec=link.plan.plan.tasks.find(t=>t.id===link.task)!;
   if(previous.kind==='end-turn')continue;
   const actor=view.players.find(p=>p.id===spec.actor);
   // Only certify observed movement/recovery or completed transfer. Combat
   // preparations require observable downstream conditions, not a dice label.
   const dependents=link.plan.plan.tasks.filter(t=>t.dependsOn.includes(spec.id));
   const ball=view.ball;
   const success=previous.kind==='move'?actor?.cell===previous.path.destination&&actor.status==='standing'&&(!previous.path.hasBall||ball.kind==='held'&&ball.player===spec.actor):
    previous.kind==='pass'||previous.kind==='handoff'?ball.kind==='held'&&ball.player===previous.target:
    dependents.length>0&&dependents.every(t=>t.conditions.every(c=>conditionMet(view,c)));
   plans.push(recordCollectiveTask(link.plan,link.task,previous,success));
  }
  return remember(generator.regenerate(view,[outcome.bribes[0]!,outcome.bribes[1]!],plans));
 },tree,policy);
 return Object.freeze({...result,regeneration:generator.usage(),rootDiagnostics:root.diagnostics,rootPlans:root.collective?.decision.registry.plans??[],rootLinks:(action:MacroAction)=>associations.get(action)??[]});
}
