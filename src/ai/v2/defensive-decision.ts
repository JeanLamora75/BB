import type {CombatPolicy} from './combat-policy.js';
import {SnapshotCache} from './snapshot-cache.js';
import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import type {MacroAction} from './macro-actions.js';
import {defensiveContext} from './defensive-context.js';
import {defensivePressure} from './defensive-pressure.js';
import {defensiveScreens} from './defensive-screens.js';
import {defensiveReceivers} from './defensive-receivers.js';
import {defensiveRecovery,recoveryPhase} from './defensive-recovery.js';
import {coordinateDefense} from './defensive-coordination.js';
import {offensiveProgress} from './offensive-progress.js';
import {buildRegeneratedAnticipation,type CandidateEnrichment,type RegenerationLimits} from './anticipation-actions.js';
import type {TreeLimits} from './anticipation-tree.js';
import {evaluateAnticipation,type LeafEvaluationLimits} from './anticipation-evaluation.js';
import {anticipationDiagnostics} from './anticipation-diagnostics.js';
import type {PlanProgress} from './collective-plan.js';

export type DefensiveLimits=Readonly<{tree:TreeLimits;regeneration:RegenerationLimits;evaluation:LeafEvaluationLimits;normalWidth:number;enrichmentStates:number;pressureChecks:number;pressureIntents:number;screens:number;receivers:number;recoveryChecks:number;recoveryIntents:number;coordinationPairs:number;coordinationPlans:number}>;
export function interleaveDefensiveFamilies(families:readonly (readonly MacroAction[])[]){
 const seen=new Set<MacroAction>(),out:MacroAction[]=[];
 for(let i=0;families.some(f=>i<f.length);i++)for(const f of families){const a=f[i];if(a&&!seen.has(a)){seen.add(a);out.push(a);}}
 return Object.freeze(out);
}
export function defensiveWidth(normalWidth:number,maximum:number,urgent:boolean){
 return Math.min(maximum,urgent?maximum:normalWidth);
}
// Pure experimental decision. Real execution and possession transitions belong to caller.
export function decideDefense(source:Drive,match:MatchContext,limits:DefensiveLimits,active:readonly PlanProgress[]=[],policy?:CombatPolicy){
 for(const n of [limits.normalWidth,limits.enrichmentStates,limits.pressureChecks,limits.pressureIntents,limits.screens,limits.receivers,limits.recoveryChecks,limits.recoveryIntents,limits.coordinationPairs,limits.coordinationPlans])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid defensive budget');
 const view={...source.tacticalView(),match};
 const phase=recoveryPhase(view),context=defensiveContext(view);
 if(phase==='offense'||phase==='unresolved')return Object.freeze({status:phase==='offense'?'offensive-transition' as const:'not-defensive' as const,action:null,context,phase});
 const width=defensiveWidth(limits.normalWidth,limits.tree.width??8,context.urgent||phase==='recover');
 let states=0,skipped=0,offensiveBranches=0;
 const enrich:CandidateEnrichment=(v,actions,_entries,combat,_transfers,snapshot)=>{
  const phase=recoveryPhase(v);
  if(phase==='unresolved')return {preferred:[],plans:[],incomplete:false};
  if(states>=limits.enrichmentStates){skipped++;return {preferred:[],plans:[],incomplete:true};}
  states++;
  if(phase==='offense'){
   offensiveBranches++;
   const p=offensiveProgress(v,actions);
   return {preferred:p.intents.filter(i=>i.progress>0).map(i=>i.action),plans:[],incomplete:p.diagnostics.searchTruncated||p.diagnostics.rejected>0};
  }
  const c=defensiveContext(v,snapshot);
  const p=defensivePressure(v,actions,combat,{checks:limits.pressureChecks,intents:limits.pressureIntents},limits.regeneration.ledger);
  const s=defensiveScreens(v,actions,limits.screens),r=defensiveReceivers(v,actions,limits.receivers);
  const b=defensiveRecovery(v,actions,combat,{checks:limits.recoveryChecks,intents:limits.recoveryIntents},limits.regeneration.ledger);
  const collective=coordinateDefense(v,actions,combat,{pairs:limits.coordinationPairs,plans:limits.coordinationPlans},limits.regeneration.ledger);
  const attack=p.intents.filter(i=>i.kind!=='pressure').map(i=>i.first);
  const pressure=p.intents.filter(i=>i.kind==='pressure').map(i=>i.first);
  const screens=s.intents.map(i=>i.action),receivers=r.intents.map(i=>i.action);
  const recovery=b.intents.map(i=>i.first),plans=collective.candidates.map(i=>i.first);
  const families=phase==='recover'?[recovery,plans,screens,receivers,attack,pressure]:c.urgent?[attack,receivers,screens,recovery,plans,pressure]:c.protectLead?[screens,receivers,attack,plans,recovery,pressure]:[attack,screens,receivers,pressure,recovery,plans];
  return {preferred:interleaveDefensiveFamilies(families),plans:[...p.intents.flatMap(i=>i.plan?[i.plan]:[]),...b.intents.flatMap(i=>i.plan?[i.plan]:[]),...collective.candidates.map(i=>i.plan)],incomplete:p.diagnostics.truncated||s.diagnostics.truncated||s.diagnostics.searchTruncated||r.diagnostics.truncated||b.diagnostics.truncated||collective.diagnostics.truncated};
 };
 const snapshots=new SnapshotCache(32,limits.regeneration.ledger);
 const tree=buildRegeneratedAnticipation(source,match,{...limits.tree,width},limits.regeneration,enrich,active,snapshots,policy);
 const evaluation=evaluateAnticipation(tree.root,match,tree.reference,limits.evaluation,snapshots,limits.regeneration.ledger);
 const diagnostics=anticipationDiagnostics(tree.root,evaluation.root,evaluation.bounds);
 const choice=diagnostics.comparison.choice;
 return Object.freeze({status:choice.action?'selected' as const:'defer' as const,action:choice.action,choice,context,phase,width,tree,evaluation,diagnostics,enrichment:Object.freeze({states,skipped,offensiveBranches}),requiresReplan:true});
}
