import type {TurnState} from "./activation.js";
import type {Player} from "./state.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {selectNativePicker,type NativePicker} from "./drefsante-picker.js";
import {createNativeSecondPlayerStage,type NativeSecondPlayerOptions} from "./drefsante-second-player.js";

import {createNativeLooseApproachStage,createNativeUnreachablePlayersStage,type NativeLooseApproachOptions} from "./drefsante-loose-approach.js";
import {createNativeLooseReceiverStage,createNativeLooseRiseStage} from "./drefsante-loose-receiver.js";
import {createNativeLooseCombatStage,type NativeLooseCombatOptions} from "./drefsante-loose-combat.js";
import {createNativeLooseContinuationStage,nativeLooseEndTurn,createNativeLooseRetreatStage,createNativeLooseStabStage,createNativeLooseBombStage,createNativeLooseFoulStage} from "./drefsante-loose-special.js";
type ThresholdStage=(t:TurnState,s:NativeDecisionState,threshold:number)=>NativeDecisionState;
type CombatStage=(t:TurnState,s:NativeDecisionState,firstThreshold:number,secondThreshold:number)=>NativeDecisionState;
type SecondPlayerStage=(t:TurnState,s:NativeDecisionState,picker:Player|undefined)=>NativeDecisionState;
/** D07 entry point dependencies. All stage implementations are required:
 * unresolved specialized stages must not accidentally become EndTurn.
 * This adapter preserves the native branch ordering, including reservations
 * around preparations; it is not itself a claim of full tactical parity. */
export type NativeLooseBallStages=Readonly<{
 pickupAndScore?:ThresholdStage;
 removeSpecificPlayers?:NativeDecisionStage;
 continueMovedPlayer?:NativeDecisionStage;
 safeReceiver?:ThresholdStage;
 unreachablePlayers?:NativeDecisionStage;
 neighbourCombat?:CombatStage;
 ordinaryCombat?:CombatStage;
 warmOpponentReach:(t:TurnState)=>void;
 riseBeforeRisk?:NativeDecisionStage;
 stabBlitz?:NativeDecisionStage;
 bomb?:NativeDecisionStage;
 closerToBall?:ThresholdStage;
 approachOptions?:NativeLooseApproachOptions;
 combatOptions?:NativeLooseCombatOptions;
 awayFromStronger?:ThresholdStage;
 foulWithoutSupport?:NativeDecisionStage;
 endTurn?:NativeDecisionStage;
 picker?:(t:TurnState)=>NativePicker|undefined;
}>& (Readonly<{secondPlayer:SecondPlayerStage;secondPlayerOptions?:never}> | Readonly<{secondPlayer?:never;secondPlayerOptions:NativeSecondPlayerOptions}>);
/** Native getPlayerWithHighestProbabilityTopickUpBallAndScore is an
 * unfinished stub: it visits the available roster and always returns null.
 * Do not fabricate a new scoring tactic in an equivalence engine. */
export const nativePickupAndScoreStage:ThresholdStage=(_t,s,_threshold)=>s;
/** removeSpecificPlayers reserves ordinary unavailable Ball & Chain actors
 * for their dedicated branch. Preserve any pre-existing selected action. */
export const nativeReserveSpecificPlayers:NativeDecisionStage=(t,s)=>{
 for(const p of t.match.players){
  if(p.side===t.match.activeSide&&p.position&&!p.used&&p.posture!=="stunned"&&p.skills.some(x=>x.replace(/ /g,"").toLowerCase()==="ballandchain"))
   s.exclusions.addException(p,"Ball&Chain Player");
 }
 return s;
};
const reason="Will take the ball";
/** Enclose preparatory calls in the native temporary reservation. Existing
 * exclusions survive; only a newly inserted reservation is removed. */
function withPicker(s:NativeDecisionState,picker:NativePicker|undefined,run:(s:NativeDecisionState)=>NativeDecisionState,reserveNull=false):NativeDecisionState{
 if(!picker&&!reserveNull)return run(s);
 const actor=picker?.player??null;
 const inserted=!actor?.used&&!s.exclusions.addException(actor,reason);
 const out=run(s);
 if(inserted)out.exclusions.release(actor?.id??null);
 return out;
}
/** Native fallback can intentionally be called even after possession changes.
 * Recompute from the supplied board each invocation; never reuse an action
 * proposed before a support move, block or turnover. */
export function createNativeLooseBallStage(d:NativeLooseBallStages):NativeDecisionStage{
 const continuation=d.continueMovedPlayer??createNativeLooseContinuationStage(d.approachOptions);
 const rise=d.riseBeforeRisk??createNativeLooseRiseStage(createNativeLooseStabStage(false,d.approachOptions),d.approachOptions);
 const retreat=d.awayFromStronger??createNativeLooseRetreatStage(rise,d.approachOptions);
 const bomb=d.bomb??createNativeLooseBombStage(d.approachOptions);
 const foul=d.foulWithoutSupport??createNativeLooseFoulStage(rise,{...d.approachOptions,playerValue:d.secondPlayerOptions?.playerValue??(()=>{throw new Error('D07 foul requires native roster values');})});
 const stabBlitz=d.stabBlitz??createNativeLooseStabStage(true,d.approachOptions);
 const secondPlayer=d.secondPlayer??createNativeSecondPlayerStage(d.secondPlayerOptions!);
 const safeReceiver=d.safeReceiver??createNativeLooseReceiverStage({riseBeforeRisk:rise,blizzard:d.approachOptions?.blizzard});
 const closerToBall=d.closerToBall??createNativeLooseApproachStage(d.approachOptions);
 const unreachablePlayers=d.unreachablePlayers??createNativeUnreachablePlayersStage(d.approachOptions);
 const neighbourCombat=d.neighbourCombat??createNativeLooseCombatStage(true,d.combatOptions);
 const ordinaryCombat=d.ordinaryCombat??createNativeLooseCombatStage(false,d.combatOptions);
 return (t,input)=>{
  if(t.pendingBomb)return bomb(t,{...input,action:undefined});
  if(input.action)return input;
  let s=(d.pickupAndScore??nativePickupAndScoreStage)(t,input,.5);
  s=(d.removeSpecificPlayers??nativeReserveSpecificPlayers)(t,s);
  const picker=(d.picker??selectNativePicker)(t);
  const doPickup=()=>{
   if(!picker)return false; // Native also proposes a zero-estimate No Hands move; resolution forces the failed pickup.
   s={...s,action:picker.action,exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
   return true;
  };
  s=withPicker(s,picker,current=>{
   let next=current;
   if(t.match.ball.kind!=="carried"){
    next=continuation(t,next);
    next=safeReceiver(t,next,.99);
   }
   next=secondPlayer(t,next,picker?.player);
   next=unreachablePlayers(t,next);
   next=neighbourCombat(t,next,.88,.88);
   return neighbourCombat(t,next,.88,.5);
  },t.match.ball.kind==="loose");
  if(picker){
   d.warmOpponentReach(t);
   s=withPicker(s,picker,current=>ordinaryCombat(t,current,.88,.88));
   s=withPicker(s,picker,current=>rise(t,current));
   if(!s.action&&picker.pathProbability>=.5&&doPickup())return s;
   s=stabBlitz(t,s);
   s=ordinaryCombat(t,s,.5,.88);
  }
  s=bomb(t,s);
  s=closerToBall(t,s,.87);
  if(picker&&!s.action&&doPickup())return s;
  s=retreat(t,s,.99);
  s=foul(t,s);
  s=retreat(t,s,.8);
  s=retreat(t,s,.2);
  if(!s.action)s.exclusions.clear();
  s=rise(t,s);
  return (d.endTurn??nativeLooseEndTurn)(t,s);
 };
}
