import {createNativeLooseBombStage,createNativeLooseContinuationStage} from "./drefsante-loose-special.js";
import type {TurnState} from "./activation.js";
import type {MacroAction} from "./lugl-actions.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {tacticalContext,type TacticalContext} from "./drefsante-tactical-context.js";
export type NativeDecisionState=Readonly<{
 context:TacticalContext;exclusions:DrefsanteDecisionExclusions;
 action?:MacroAction;movingCarrierToSafeScore?:boolean;
}>;
export type NativeDecisionStage=(t:TurnState,state:NativeDecisionState)=>NativeDecisionState;
export type NativeDispatchStages=Readonly<{
 availableActorIds:(t:TurnState)=>readonly string[];
 cleanCache:()=>void;
 own:NativeDecisionStage;
 opponent:NativeDecisionStage;
 fallback:NativeDecisionStage;
 modifyForBloodLust:(t:TurnState,state:NativeDecisionState&{action:MacroAction})=>MacroAction;
}>;
/** D01 DrefsanteAI.move top-level composition. "Opponent" includes
 * continuation and roster filtering even if neither opponent possesses the
 * ball, and fallback is not restricted to loose possession. Branch
 * implementations are injected explicitly; an incomplete branch must not
 * silently become EndTurn. Blood Lust transformation is last. */
export function dispatchNativeTactics(t:TurnState,stages:NativeDispatchStages):MacroAction{
 if(t.pendingBomb||t.activation?.bloodLustActive){
  const forced=(t.pendingBomb?createNativeLooseBombStage():createNativeLooseContinuationStage())(t,{context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()}).action;
  if(!forced&&t.activation?.bloodLustActive&&!t.pendingBomb)return {kind:"move",playerId:t.activation.playerId,path:[]};
  if(!forced)throw new Error("mandatory specialized continuation unresolved");
  return forced;
 }
 if(!stages.availableActorIds(t).length)return {kind:"endTurn"};
 stages.cleanCache();
 let current:NativeDecisionState={context:tacticalContext(t),exclusions:new DrefsanteDecisionExclusions()};
 if(current.context.possession==="own")current=stages.own(t,current);
 if(!current.action)current=stages.opponent(t,current);
 if(!current.action)current=stages.fallback(t,current);
 if(!current.action)throw new Error("Drefsante dispatch reached no explicit action");
 return stages.modifyForBloodLust(t,{...current,action:current.action});
}

/** Compose explicitly ordered decision stages. A preparation is itself a
 * decision: later stages must not overwrite it or clear its exclusions. */
export function composeNativeDecisionStages(stages:readonly NativeDecisionStage[]):NativeDecisionStage{
 const ordered=[...stages];
 return (t,s)=>{
  let state=s;
  for(const stage of ordered){
   if(state.action)break;
   state=stage(t,state);
  }
  return state;
 };
}
