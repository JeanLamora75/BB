import type {TurnState} from "./activation.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import type {ProtectedCarrierDispatchDependencies} from "./carrier-protection.js";
import {createProtectedCarrierDispatcher} from "./carrier-protection.js";
import {prepareReceiverReservation,chooseReceiverPositioning} from "./receiver-reservation.js";
import {rankReceiverTransfers,type ReceiverTransferCandidate} from "./receiver-transfer-arbitration.js";
import type {ReceiverPassOptions} from "./receiver-pass.js";
import {ReachCache} from "./reach-cache.js";
import {nativeTeamTouchdownProposal,nativeSimplestLastTurnPass,reserveScoringTransfer,prepareAutonomousScoringRisk} from "./receiver-autonomous-decision.js";

export type ReceiverDecisionRequest=Readonly<{
 receiverId:string;threshold:number;strict:boolean;
}>;
type DecisionOptions=Omit<ReceiverPassOptions,"exclusions">;
export type ReceiverPreparationOptions=Readonly<{
 threshold:(t:TurnState,s:NativeDecisionState)=>number|undefined;
 weather?:(t:TurnState)=>DecisionOptions;
}>;
export type ReceiverDecisionOptions=Readonly<{
 /** Optional compatibility/diagnostic override. Without it, the receiver
  * and scoring threshold are selected autonomously in the D03/D06 chain. */
 request?:(t:TurnState,s:NativeDecisionState)=>ReceiverDecisionRequest|undefined;
 weather?:(t:TurnState)=>DecisionOptions;
}>;
const own=(t:TurnState,s:NativeDecisionState)=>!s.action&&!t.activation&&s.context.possession==="own";
const validThreshold=(p:number)=>{
 if(!Number.isFinite(p)||p<0||p>1)throw new Error("invalid receiver decision threshold");
};
/** D06 preparation is a decision, not a bonus on unrelated candidates.
 * A reservation propagates in the same context; a move stops later stages. */
export function createReceiverPreparationStage(options:ReceiverPreparationOptions,cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(!own(t,s))return s;
  const threshold=options.threshold(t,s);
  if(threshold===undefined)return s;
  validThreshold(threshold);
  const preparation=prepareReceiverReservation(t,s.exclusions,threshold);
  const proposal=chooseReceiverPositioning(t,preparation,threshold,options.weather?.(t)??{},cache);
  return proposal?{...s,action:proposal.action}:s;
 };
}
export function selectReceiverDecision(t:TurnState,s:NativeDecisionState,request:ReceiverDecisionRequest,weather:DecisionOptions={},cache=new ReachCache()):ReceiverTransferCandidate|undefined{
 if(!own(t,s))return undefined;
 validThreshold(request.threshold);
 return rankReceiverTransfers(t,request.receiverId,{...weather,exclusions:s.exclusions},cache)
  .find(c=>request.strict?c.probability>request.threshold:c.probability>=request.threshold);
}
/** Only the first executable action enters D01. There is deliberately no
 * stored follow-up command: the next decision sees actual possession,
 * consumed resources and current exclusions and evaluates the board anew. */
export function createReceiverTransferStage(options:ReceiverDecisionOptions,cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(!own(t,s))return s;
  if(!options.request){
   const pass=nativeSimplestLastTurnPass(t,{...options.weather?.(t),exclusions:s.exclusions},cache);
   return pass?{...s,action:pass.action}:s;
  }
  const request=options.request(t,s);
  if(!request)return s;
  const candidate=selectReceiverDecision(t,s,request,options.weather?.(t)??{},cache);
  return candidate?{...s,action:candidate.first}:s;
 };
}
export type ReceiverAwareDispatchDependencies=ProtectedCarrierDispatchDependencies&Readonly<{
 receiverPreparation:ReceiverPreparationOptions;
 receiverTransfer:ReceiverDecisionOptions;
 /** Caller specifies preparation placement; native call order is qualified
  * independently. Existing caller stages retain their own sequence. */
 preparationPlacement:"before-carrier"|"after-carrier";
}>;
/** Concrete D01/D03/D05/D06 composition. D03's existing lastTurnPass slot is
 * used, so earlier stalling/TD/throw priority is unchanged. The fallback in
 * that slot is retained when D06 declines. D05 protection is unchanged. */
export function createReceiverAwareDispatcher(d:ReceiverAwareDispatchDependencies,cache=new ReachCache()):(t:TurnState)=>ReturnType<ReturnType<typeof createProtectedCarrierDispatcher>>{
 const prepare=createReceiverPreparationStage(d.receiverPreparation,cache);
 const transfer=createReceiverTransferStage(d.receiverTransfer,cache);
 const autonomous=!d.receiverTransfer.request;
 return createProtectedCarrierDispatcher({...d,
  ownBeforeCarrier:d.preparationPlacement==="before-carrier"?[...d.ownBeforeCarrier,prepare]:d.ownBeforeCarrier,
  ownAfterCarrier:d.preparationPlacement==="after-carrier"?[prepare,...d.ownAfterCarrier]:d.ownAfterCarrier,
  carrier:{...d.carrier,...(autonomous?{
   touchdownProposal:(t:TurnState,s:NativeDecisionState,direct:Parameters<NonNullable<ProtectedCarrierDispatchDependencies["carrier"]["touchdownProposal"]>>[2])=>
    nativeTeamTouchdownProposal(t,{...d.receiverTransfer.weather?.(t),exclusions:s.exclusions},cache,direct),
   finishTouchdown:(t:TurnState,s:NativeDecisionState,p:Parameters<ProtectedCarrierDispatchDependencies["carrier"]["finishTouchdown"]>[2])=>
    {const next=p.probability<1&&(p.action.kind==="pass"||p.action.kind==="handoff")?prepareAutonomousScoringRisk(t,s):s;
     return next.action?next:d.carrier.finishTouchdown(t,reserveScoringTransfer(t,next,p),p);}
  }:{}),lastTurnPass:(t,s)=>{
   const next=transfer(t,s);
   return next.action?next:d.carrier.lastTurnPass(t,next);
  }}
 },cache);
}
