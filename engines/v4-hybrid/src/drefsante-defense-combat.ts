import type {TurnState} from "./activation.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";
import type {Player} from "./state.js";
import {ReachCache} from "./reach-cache.js";
import {createNativeLooseCombatStage,type NativeLooseCombatOptions} from "./drefsante-loose-combat.js";

/** Target overload preserves assist/survival argument order, unlike the
 * untargeted native block entry. Never replace the carrier by its neighbours. */
export function createNativeCarrierCombatStage(options:NativeLooseCombatOptions={},cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,carrier:Player,assist:number,survival:number)=>createNativeLooseCombatStage(true,options,cache,{targets:()=>new Set([carrier.id])})(t,s,assist,survival);
}
export function createNativeStationaryDefenseCombatStage(options:NativeLooseCombatOptions={},cache=new ReachCache()){
 return createNativeLooseCombatStage(false,options,cache,{stationaryOnly:true});
}
