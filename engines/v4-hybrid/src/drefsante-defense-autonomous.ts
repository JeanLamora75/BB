import {createNativeMarkReceiverStage,createNativeImproveDefenseStage} from "./drefsante-defense-residual.js";
import type {TurnState} from "./activation.js";
import type {Player} from "./state.js";
import {selectNativeDefenseThrow,nativeThrowMovement} from "./drefsante-defense-throw-selector.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";
import {ReachCache} from "./reach-cache.js";
import {nativeCarrierInBorder,nativeCarrierScoringProjection} from "./drefsante-carrier-stage.js";
import {createNativeOpponentBallStage,type NativeDefenseStages} from "./drefsante-defense.js";
import {createNativePressureStage,defensiveTackleZones} from "./drefsante-defense-pressure.js";
import {createNativeCarrierCombatStage,createNativeStationaryDefenseCombatStage} from "./drefsante-defense-combat.js";
import {createNativeLooseCombatStage,type NativeLooseCombatOptions} from "./drefsante-loose-combat.js";
import {createNativeLooseReceiverStage,createNativeLooseRiseStage} from "./drefsante-loose-receiver.js";
import {createNativeLooseBombStage,createNativeLooseContinuationStage,createNativeLooseStabStage} from "./drefsante-loose-special.js";

export function nativeLastDefendingTeam(t:TurnState):boolean{
 return t.match.turns[0]===8&&t.match.turns[1]===8;
}
export function nativeDefensiveCarrierCanScore(t:TurnState,carrier:Player):boolean{
 if(!carrier.position||carrier.posture!=="standing"||carrier.ma<=0)return false;
 const sprint=carrier.skills.some(s=>s.toLowerCase()==="sprint");
 return nativeCarrierScoringProjection(t.match,{...carrier,used:false},carrier.position,false,0,sprint?3:2).turnsToScore===0;
}
/** Preparation and the actual throw are distinct macro actions. */
export function createNativeDefenseThrowStage(weather:{sunny?:boolean;blizzard?:boolean}={},cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,carrier:Player,safe:boolean):NativeDecisionState=>{
  if(s.action)return s;
  const selection=selectNativeDefenseThrow(t,carrier,safe,weather,cache);
  if(!selection)return s;
  if(selection.kind==="throw")return {...s,action:{kind:"throwPlayer",playerId:selection.selected.thrower.id,ammoId:selection.selected.ammo.id,target:selection.selected.target,path:nativeThrowMovement(selection.selected,"throw")},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
  return {...s,action:{kind:"move",playerId:selection.selected.ammo.id,path:nativeThrowMovement(selection.selected,"prepare")},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
 };
}
export function nativeDefenseThrowEligibility(t:TurnState,s:NativeDecisionState,carrier:Player,safe:boolean):NativeDecisionState{
 return createNativeDefenseThrowStage()(t,s,carrier,safe);
}
export type NativeAutonomousDefenseOptions=Partial<Pick<NativeDefenseStages,"throwPlayer"|"markReceiver"|"improvePosition">>&Readonly<{combat?:NativeLooseCombatOptions;blizzard?:boolean;sunny?:boolean}>;
export function createNativeDefenseStages(options:NativeAutonomousDefenseOptions={},cache=new ReachCache()):NativeDefenseStages{
 const weather={blizzard:options.blizzard,sunny:options.sunny};
 const combat={...weather,...options.combat};
 const rise=createNativeLooseRiseStage(createNativeLooseStabStage(false,weather,cache),weather,cache);
 return {
  continueMovedPlayer:createNativeLooseContinuationStage(weather,cache),
  carrierCombat:createNativeCarrierCombatStage(combat,cache),
  pressure:createNativePressureStage({lastTeamToPlay:nativeLastDefendingTeam,canReachTouchdown:nativeDefensiveCarrierCanScore,riseBeforeRisk:rise,...weather},cache),
  neighbourCombat:createNativeLooseCombatStage(true,combat,cache),
  markReceiver:options.markReceiver??createNativeMarkReceiverStage(options.blizzard,cache),
  bomb:createNativeLooseBombStage(weather),
  lastTeamToPlay:nativeLastDefendingTeam,
  canReachTouchdown:nativeDefensiveCarrierCanScore,
  carrierTackleZones:defensiveTackleZones,
  carrierInBorder:(t,p)=>nativeCarrierInBorder(t.match,p,p.position!),
  throwPlayer:options.throwPlayer??createNativeDefenseThrowStage(weather,cache),
  blockOnly:createNativeStationaryDefenseCombatStage(combat,cache),
  safeReceiver:createNativeLooseReceiverStage({...weather,riseBeforeRisk:rise},cache),
  ordinaryCombat:createNativeLooseCombatStage(false,combat,cache),
  improvePosition:options.improvePosition??createNativeImproveDefenseStage(rise,options.blizzard,cache),
  stabBlitz:createNativeLooseStabStage(true,weather,cache),
 };
}
export function createNativeAutonomousDefenseStage(options:NativeAutonomousDefenseOptions={},cache=new ReachCache()){
 const stage=createNativeOpponentBallStage(createNativeDefenseStages(options,cache));
 return (t:TurnState,s:NativeDecisionState):NativeDecisionState=>{
  const r=stage(t,s),a=r.action;
  return !s.action&&a&&(a.kind==="block"||a.kind==="blitz"||a.kind==="jumpUpBlock")?{...r,action:{...a,nativeDefensePush:true}}:r;
 };
}
