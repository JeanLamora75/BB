import type {TurnState} from "./activation.js";
import type {MacroAction} from "./lugl-actions.js";
import {DrefsanteDecisionExclusions,drefsanteLocalBlockOpportunities,type BlockAvailabilityContext} from "./drefsante-action-availability.js";
import {estimateNativeCombat,type NativeCombatOptions} from "./drefsante-block-metrics.js";
import {combatInterest,compareCombatPrimary,type CombatMetrics} from "./drefsante-tactical-context.js";

type Strike=Extract<MacroAction,{targetId:string}>;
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
 supportGain:(playerId:string,targetId:string)=>number;
}>):readonly NativeRankedCombat[]{
 const ball=t.match.ball;
 const candidates=drefsanteLocalBlockOpportunities(t,{phase:options.phase??"play",exclusions,targetIds:options.targetIds});
 return candidates.map(c=>{
  const a=t.match.players.find(p=>p.id===c.playerId)!,b=t.match.players.find(p=>p.id===c.targetId)!;
  const {turnSurvival,putKo,difference}=estimateNativeCombat(t,a,b,a.position!,false,options.blockOptions?.(a.id,b.id));
  const action:Strike={kind:c.requiresJumpUp?"jumpUpBlock":"block",playerId:a.id,targetId:b.id};
  return {action,metrics:{turnSurvival,putKo},strengthDifference:difference,pathProbability:1,carrier:ball.kind==="carried"&&ball.playerId===a.id,prone:c.requiresJumpUp,supportGain:()=>options.supportGain(a.id,b.id)};
 });
}
