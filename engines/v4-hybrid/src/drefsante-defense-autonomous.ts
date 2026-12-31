import {createNativeMarkReceiverStage,createNativeImproveDefenseStage} from "./drefsante-defense-residual.js";
import type {TurnState} from "./activation.js";
import type {Player} from "./state.js";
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
/** Compose actual autonomous stages. The remaining throw-player dependency is
 * deliberately mandatory until its concrete native port is qualified. */
export type NativeAutonomousDefenseOptions=Pick<NativeDefenseStages,"throwPlayer">&Partial<Pick<NativeDefenseStages,"markReceiver"|"improvePosition">>&Readonly<{combat?:NativeLooseCombatOptions;blizzard?:boolean}>;
export function createNativeDefenseStages(options:NativeAutonomousDefenseOptions,cache=new ReachCache()):NativeDefenseStages{
 const weather={blizzard:options.blizzard};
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
  throwPlayer:options.throwPlayer,
  blockOnly:createNativeStationaryDefenseCombatStage(combat,cache),
  safeReceiver:createNativeLooseReceiverStage({...weather,riseBeforeRisk:rise},cache),
  ordinaryCombat:createNativeLooseCombatStage(false,combat,cache),
  improvePosition:options.improvePosition??createNativeImproveDefenseStage(rise,options.blizzard,cache),
  stabBlitz:createNativeLooseStabStage(true,weather,cache),
 };
}
export function createNativeAutonomousDefenseStage(options:NativeAutonomousDefenseOptions,cache=new ReachCache()){
 return createNativeOpponentBallStage(createNativeDefenseStages(options,cache));
}
