import type {CombatPolicy} from './combat-policy.js';
import {SnapshotCache} from './snapshot-cache.js';
import type {Drive} from '../../match/drive.js';
import type {MatchContext} from '../paths.js';
import {macroContext,type MacroAction} from './macro-actions.js';
import {offensiveContext,offensiveSearchPressure,type OffensiveMemory} from './offensive-context.js';
import {offensiveProgress} from './offensive-progress.js';
import {offensiveProtection} from './offensive-protection.js';
import {offensiveOpenings} from './offensive-opening.js';
import {offensiveFlanks} from './offensive-flanks.js';
import {offensiveTransfers} from './offensive-transfer.js';
import {generateCollectiveOffense} from './collective-offense.js';
import {buildRegeneratedAnticipation,type CandidateEnrichment,type RegenerationLimits} from './anticipation-actions.js';
import type {TreeLimits} from './anticipation-tree.js';
import {evaluateAnticipation,type LeafEvaluationLimits} from './anticipation-evaluation.js';
import {anticipationDiagnostics} from './anticipation-diagnostics.js';
import type {PlanProgress} from './collective-plan.js';

export type OffensiveLimits=Readonly<{tree:TreeLimits;regeneration:RegenerationLimits;evaluation:LeafEvaluationLimits;normalWidth:number;enrichmentStates:number;protectionChecks:number;protectionPlans:number;opening:number;flanks:number;transfers:number;receiverPlans:number}>;
export function interleaveOffensiveFamilies(families:readonly (readonly MacroAction[])[]){
 const seen=new Set<MacroAction>(),out:MacroAction[]=[];
 for(let i=0;families.some(f=>i<f.length);i++)for(const f of families){const a=f[i];if(a&&!seen.has(a)){seen.add(a);out.push(a);}}
 return Object.freeze(out);
}
// Pure decision: caller owns real observations and execution.
export function decideOffense(source:Drive,match:MatchContext,driveId:string,memory:OffensiveMemory|null,limits:OffensiveLimits,active:readonly PlanProgress[]=[],policy?:CombatPolicy){
 for(const n of [limits.normalWidth,limits.enrichmentStates,limits.protectionChecks,limits.protectionPlans,limits.opening,limits.flanks,limits.transfers,limits.receiverPlans])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Invalid offensive budget');
 const view={...source.tacticalView(),match};
 const context=offensiveContext(view,driveId);
 const validMemory=memory?.last.driveId===driveId&&memory.last.side===view.side&&memory.last.half===match.half&&memory.last.turn<=match.turns[view.side]?memory:null;
 const pressure=offensiveSearchPressure(validMemory);
 if(macroContext(view)!=='normal'||context.possession!=='own')return Object.freeze({status:'not-offensive' as const,action:null,context,pressure});
 const broad=context.urgent||pressure!=='normal';
 const width=Math.min(limits.tree.width??8,broad?limits.tree.width??8:limits.normalWidth);
 let states=0,skipped=0;
 let rootObservation:ReturnType<typeof offensiveContext>['observation']=null;
 const enrich:CandidateEnrichment=(v,actions,entries,combat,transfers,snapshot)=>{
  if(states===0&&v.match?.turns[v.side]===match.turns[view.side])rootObservation=offensiveContext(v,driveId,snapshot).observation;
  const ball=v.ball;
  if(ball.kind!=='held'||!v.players.some(p=>p.id===ball.player&&p.side===v.side))return {preferred:[],plans:[],incomplete:false};
  if(states>=limits.enrichmentStates){skipped++;return {preferred:[],plans:[],incomplete:true};}
  states++;
  const progress=offensiveProgress(v,actions),protection=offensiveProtection(v,actions,{checks:limits.protectionChecks,plans:limits.protectionPlans},limits.regeneration.ledger);
  const opening=offensiveOpenings(v,actions,combat,entries,limits.opening),flanks=offensiveFlanks(v,actions,limits.flanks),transfer=offensiveTransfers(v,transfers,limits.transfers);
  const receiver=generateCollectiveOffense(v,entries,limits.receiverPlans,limits.regeneration.ledger);
  const prepared=receiver.candidates.filter(c=>c.kind==='receiver-transfer');
  const preparationActions=prepared.flatMap(c=>actions.filter(a=>a.kind==='move'&&a.path===c.first.candidate.path));
  const advance=progress.intents.filter(i=>i.progress>0).map(i=>i.action);
  const alternatives=[opening.intents.map(i=>i.first),flanks.intents.map(i=>i.progress.action),transfer.intents.map(i=>i.action),protection.intents.map(i=>i.first),preparationActions];
  const families=broad?[...alternatives,advance]:[advance,...alternatives];
  const remembered=validMemory?.intent;
  const preferredFamily=remembered==='open-lane'?alternatives[0]:remembered==='flank'?alternatives[1]:remembered==='transfer'?alternatives[2]:remembered==='protect'?alternatives[3]:remembered==='advance'?advance:undefined;
  const preferred=interleaveOffensiveFamilies(!context.urgent&&pressure==='normal'&&preferredFamily?[preferredFamily,...families.filter(f=>f!==preferredFamily)]:families);
  const plans=[...protection.intents.map(i=>i.plan),...opening.prepared.map(i=>i.plan),...prepared.map(i=>i.plan)];
  return {preferred,plans,incomplete:progress.diagnostics.searchTruncated||progress.diagnostics.rejected>0||protection.diagnostics.truncated||opening.diagnostics.omitted>0||opening.diagnostics.preparedOmitted>0||flanks.diagnostics.truncated||transfer.diagnostics.omitted>0||transfer.diagnostics.rejected>0||transfer.diagnostics.searchTruncated||receiver.omitted>0};
 };
 const snapshots=new SnapshotCache(32,limits.regeneration.ledger);
 const tree=buildRegeneratedAnticipation(source,match,{...limits.tree,width},limits.regeneration,enrich,active,snapshots,policy);
 const evaluation=evaluateAnticipation(tree.root,match,tree.reference,limits.evaluation,snapshots,limits.regeneration.ledger);
 const diagnostics=anticipationDiagnostics(tree.root,evaluation.root,evaluation.bounds);
 const choice=diagnostics.comparison.choice;
 // Never convert an unresolved search into an automatic end turn.
 return Object.freeze({status:choice.action?'selected' as const:'defer' as const,action:choice.action,choice,context,rootObservation,pressure,width,tree,evaluation,diagnostics,enrichment:Object.freeze({states,skipped}),requiresReplan:true});
}
