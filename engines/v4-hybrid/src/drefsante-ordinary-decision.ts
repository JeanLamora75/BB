import type {TurnState} from "./activation.js";
import type {MacroAction} from "./lugl-actions.js";
import {DrefsanteDecisionExclusions,drefsanteLocalBlockOpportunities,type BlockAvailabilityContext} from "./drefsante-action-availability.js";
import {estimateNativeCombat,type NativeCombatOptions} from "./drefsante-block-metrics.js";
import {combatInterest,compareCombatPrimary,type CombatMetrics} from "./drefsante-tactical-context.js";
import {nativeBlockImprovementMap} from "./drefsante-assist-geometry.js";
import {nativeAssistGain,prepareNativeAssisters} from "./drefsante-assist-matching.js";
import {chooseNativeBlockPreparation} from "./drefsante-block-preparation.js";
import {ReachCache} from "./reach-cache.js";

type Strike=Readonly<{kind:"block"|"jumpUpBlock";playerId:string;targetId:string}>|Readonly<{kind:"blitz";playerId:string;targetId:string;path:Extract<MacroAction,{path:unknown}>["path"]}>;
/** Explicit D11 candidate data. Native tactical probabilities are independent
 * of the LUGL outcome projection; support gain is evaluated only on ties. */
export type NativeRankedCombat=Readonly<{
 action:Strike;metrics:CombatMetrics;strengthDifference:number;
 pathProbability:number;carrier:boolean;prone:boolean;supportGain:()=>number;
 ballAndChain?:boolean;specialized?:boolean;
}>;
export function compareNativeCombat(a:NativeRankedCombat,b:NativeRankedCombat):number{
 const primary=compareCombatPrimary(a.metrics,b.metrics);
 if(primary)return primary;
 // Two strikes by the same carrier are a native comparator contract defect.
 // Equal carrier flags intentionally fall through rather than violate antisymmetry.
 const role=Number(a.carrier)-Number(b.carrier)||Number(a.action.kind==="blitz")-Number(b.action.kind==="blitz")||Number(!!b.ballAndChain)-Number(!!a.ballAndChain);
 if(role)return role;
 if(a.ballAndChain&&b.ballAndChain)return 0;
 return b.strengthDifference-a.strengthDifference||b.supportGain()-a.supportGain()||Number(b.prone)-Number(a.prone);
}
export type NativeCombatPreparation=(candidate:NativeRankedCombat)=>MacroAction|undefined;
export type OrdinaryDecision=Readonly<{kind:"prepare"|"strike";action:MacroAction;candidate:NativeRankedCombat}>;
/** D12 ordinary gate. The source branch supplies its thresholds and its
 * preparation functions. Missing preparations are not inferred from LUGL.
 * A zero-survival candidate is skipped to ensure progress. No EndTurn fallback. */
export function chooseNativeOrdinaryCombat(candidates:readonly NativeRankedCombat[],assistThreshold:number,minSurvival:number,prepareAssist:NativeCombatPreparation,prepareStrike:NativeCombatPreparation):OrdinaryDecision|undefined{
 for(const c of [...candidates].sort(compareNativeCombat)){
  const {turnSurvival,putKo}=c.metrics;
  if(turnSurvival===0)continue;
  const ratio=combatInterest(turnSurvival,putKo);
  const approach=c.action.kind==="blitz"?c.pathProbability-1/36:1;
  if(!c.specialized&&!c.ballAndChain&&approach>assistThreshold&&(turnSurvival<assistThreshold||ratio<1)){
   const action=prepareAssist(c);
   if(action)return {kind:"prepare",action,candidate:c};
  }
  if(turnSurvival>=minSurvival&&ratio>=1){
   const action=prepareStrike(c);
   return action?{kind:"prepare",action,candidate:c}:{kind:"strike",action:c.action,candidate:c};
  }
 }
 return undefined;
}
/** Collect stationary ordinary strikes from the R3 Drefsante candidate
 * source. Unsupported activation or special strike context remains explicit;
 * never silently reinterpret it as an ordinary block. */
export function collectNativeLocalCombat(t:TurnState,exclusions:DrefsanteDecisionExclusions,options:Readonly<{
 phase?:BlockAvailabilityContext["phase"];targetIds?:ReadonlySet<string>;
 blockOptions?:(playerId:string,targetId:string)=>NativeCombatOptions;
 supportGain?:(playerId:string,targetId:string)=>number;
 blizzard?:boolean;experience?:ReadonlyMap<string,number>;
}>,cache=new ReachCache()):readonly NativeRankedCombat[]{
 const ball=t.match.ball;
 const candidates=drefsanteLocalBlockOpportunities(t,{phase:options.phase??"play",exclusions,...(options.targetIds===undefined?{}:{targetIds:options.targetIds})});
 return candidates.map(c=>{
  const a=t.match.players.find(p=>p.id===c.playerId)!,b=t.match.players.find(p=>p.id===c.targetId)!;
  const {turnSurvival,putKo,difference}=estimateNativeCombat(t,a,b,a.position!,false,{...(options.blizzard===undefined?{}:{blizzard:options.blizzard}),...options.blockOptions?.(a.id,b.id)});
  const action:Strike={kind:c.requiresJumpUp?"jumpUpBlock":"block",playerId:a.id,targetId:b.id};
  return {action,metrics:{turnSurvival,putKo},strengthDifference:difference,pathProbability:1,carrier:ball.kind==="carried"&&ball.playerId===a.id,prone:c.requiresJumpUp,supportGain:()=>{
   if(options.supportGain)return options.supportGain(a.id,b.id);
   const squares=[...nativeBlockImprovementMap(t.match,a,b,a.position!,false,false)].map(([index,gain])=>({index,gain,guardOnly:false}));
   return nativeAssistGain(prepareNativeAssisters(t,a.id,squares,exclusions,{...(options.blizzard===undefined?{}:{blizzard:options.blizzard}),...(options.experience===undefined?{}:{experience:options.experience})},cache));
  }};
 });
}

/** Compose the native stationary ordinary branch, from R3 availability to
 * D11 ranking and D12 actual support. The caller must implement the
 * special pre-strike/relevage stage (A5/A8), and supplies native thresholds.
 * This is not a full possession dispatcher and does not invent an EndTurn. */
export function chooseNativeLocalCombat(t:TurnState,exclusions:DrefsanteDecisionExclusions,options:Parameters<typeof collectNativeLocalCombat>[2]&Readonly<{assistThreshold:number;minSurvival:number;bestBlitzer?:string;prepareStrike:NativeCombatPreparation}>,cache=new ReachCache()):OrdinaryDecision|undefined{
 const candidates=collectNativeLocalCombat(t,exclusions,options,cache);
 return chooseNativeOrdinaryCombat(candidates,options.assistThreshold,options.minSurvival,c=>{
  const a=t.match.players.find(p=>p.id===c.action.playerId)!,b=t.match.players.find(p=>p.id===c.action.targetId)!;
  return chooseNativeBlockPreparation(t,a,b,a.position!,false,options.minSurvival,exclusions,options,cache);
 },options.prepareStrike);
}
