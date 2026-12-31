import type {TurnState} from "./activation.js";
import type {Player} from "./state.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {selectNativePicker,type NativePicker} from "./drefsante-picker.js";

type ThresholdStage=(t:TurnState,s:NativeDecisionState,threshold:number)=>NativeDecisionState;
type CombatStage=(t:TurnState,s:NativeDecisionState,minSurvival:number,assistThreshold:number)=>NativeDecisionState;
/** D07 entry point dependencies. All stage implementations are required:
 * unresolved specialized stages must not accidentally become EndTurn.
 * This adapter preserves the native branch ordering, including reservations
 * around preparations; it is not itself a claim of full tactical parity. */
export type NativeLooseBallStages=Readonly<{
 pickupAndScore:ThresholdStage;
 removeSpecificPlayers:NativeDecisionStage;
 continueMovedPlayer:NativeDecisionStage;
 safeReceiver:ThresholdStage;
 secondPlayer:(t:TurnState,s:NativeDecisionState,picker:Player|undefined)=>NativeDecisionState;
 unreachablePlayers:NativeDecisionStage;
 neighbourCombat:CombatStage;
 ordinaryCombat:CombatStage;
 warmOpponentReach:(t:TurnState)=>void;
 riseBeforeRisk:NativeDecisionStage;
 stabBlitz:NativeDecisionStage;
 bomb:NativeDecisionStage;
 closerToBall:ThresholdStage;
 awayFromStronger:ThresholdStage;
 foulWithoutSupport:NativeDecisionStage;
 endTurn:NativeDecisionStage;
 /** CaseProbability gate must be supplied by the qualified picker adapter. */
 pickupGateProbability:(picker:NativePicker)=>number;
 picker?:(t:TurnState)=>NativePicker|undefined;
}>;
const reason="Will take the ball";
/** Enclose preparatory calls in the native temporary reservation. Existing
 * exclusions survive; only a newly inserted reservation is removed. */
function withPicker(s:NativeDecisionState,picker:NativePicker|undefined,run:(s:NativeDecisionState)=>NativeDecisionState):NativeDecisionState{
 if(!picker)return run(s);
 const inserted=!picker.player.used&&!s.exclusions.addException(picker.player,reason);
 const out=run(s);
 if(inserted)out.exclusions.release(picker.player.id);
 return out;
}
/** Native fallback can intentionally be called even after possession changes.
 * Recompute from the supplied board each invocation; never reuse an action
 * proposed before a support move, block or turnover. */
export function createNativeLooseBallStage(d:NativeLooseBallStages):NativeDecisionStage{
 return (t,input)=>{
  if(input.action)return input;
  let s=d.pickupAndScore(t,input,.5);
  s=d.removeSpecificPlayers(t,s);
  const picker=(d.picker??selectNativePicker)(t);
  const doPickup=()=>{
   if(!picker||picker.pickupEstimate<=0)return false; // No Hands: refuse physically impossible pickup.
   s={...s,action:picker.action,exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
   return true;
  };
  s=withPicker(s,picker,current=>{
   let next=current;
   if(t.match.ball.kind!=="carried"){
    next=d.continueMovedPlayer(t,next);
    next=d.safeReceiver(t,next,.99);
   }
   next=d.secondPlayer(t,next,picker?.player);
   next=d.unreachablePlayers(t,next);
   next=d.neighbourCombat(t,next,.88,.88);
   return d.neighbourCombat(t,next,.88,.5);
  });
  if(picker){
   d.warmOpponentReach(t);
   s=withPicker(s,picker,current=>d.ordinaryCombat(t,current,.88,.88));
   s=withPicker(s,picker,current=>d.riseBeforeRisk(t,current));
   if(!s.action&&d.pickupGateProbability(picker)>=.5&&doPickup())return s;
   s=d.stabBlitz(t,s);
   s=d.ordinaryCombat(t,s,.5,.88);
  }
  s=d.bomb(t,s);
  s=d.closerToBall(t,s,.87);
  if(picker&&!s.action&&doPickup())return s;
  s=d.awayFromStronger(t,s,.99);
  s=d.foulWithoutSupport(t,s);
  s=d.awayFromStronger(t,s,.8);
  s=d.awayFromStronger(t,s,.2);
  if(!s.action)s.exclusions.clear();
  s=d.riseBeforeRisk(t,s);
  return d.endTurn(t,s);
 };
}
