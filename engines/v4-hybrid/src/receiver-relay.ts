import type {TurnState} from "./activation.js";
import type {Player} from "./state.js";
import type {MacroAction} from "./lugl-actions.js";
import {ReachCache} from "./reach-cache.js";
import {chooseReceiverHandoff,estimateReceiverHandoff,estimateVirtualReceiverHandoff} from "./receiver-handoff.js";
import {chooseReceiverPass,estimateReceiverPass,estimateVirtualReceiverPass,type ReceiverPassOptions} from "./receiver-pass.js";

export type ReceiverRelayOrder="pass-then-handoff"|"handoff-then-pass";
type TransferAction=Extract<MacroAction,{targetId:string;path:unknown}>;
export type ReceiverRelayPlan=Readonly<{
 order:ReceiverRelayOrder;carrierId:string;relayId:string;receiverId:string;
 first:TransferAction;second:TransferAction;
 firstEstimate:number;secondEstimate:number;probability:number;
}>;
const hands=(p:Player)=>!p.skills.some(s=>s.replace(/ /g,"").toLowerCase()==="nohands");
function availableRelay(p:Player,t:TurnState,options:ReceiverPassOptions):boolean{
 return p.side===t.match.activeSide&&!!p.position&&p.posture==="standing"&&!p.used&&!p.distracted&&hands(p)&&
  options.exclusions?.allows(p.id,"move")!==false&&options.exclusions?.allows(p.id,"receive")!==false;
}
/** Conditional state after the first transfer succeeds. This is planning
 * only, not a physical transition or a claim that the first transfer succeeds. */
export function relayAfterFirstSuccess(t:TurnState,first:TransferAction):TurnState{
 if(first.kind!=="pass"&&first.kind!=="handoff")throw new Error("not a transfer");
 if(t.activation||!t.resources[first.kind]||t.match.ball.kind!=="carried"||t.match.ball.playerId!==first.playerId||first.playerId===first.targetId)throw new Error("invalid first transfer");
 const a=t.match.players.find(p=>p.id===first.playerId),b=t.match.players.find(p=>p.id===first.targetId);
 if(!a?.position||!b?.position||a.side!==b.side||a.side!==t.match.activeSide||a.used||a.posture!=="standing"||b.used||b.posture!=="standing"||!hands(a)||!hands(b))throw new Error("invalid relay actors");
 const position=first.path.at(-1)?.destination??a.position;
 return {...t,resources:{...t.resources,[first.kind]:false},match:{...t.match,
  players:t.match.players.map(p=>p.id===a.id?{...p,position,used:true}:p),
  ball:{kind:"carried",playerId:b.id}}};
}
function single(t:TurnState,id:string,kind:"pass"|"handoff",options:ReceiverPassOptions,cache:ReachCache){
 if(kind==="pass"){
  const action=chooseReceiverPass(t,id,options,cache);
  return action?{action:action.action,estimate:action.probability}:undefined;
 }
 const action=chooseReceiverHandoff(t,id,options,cache);
 return action?{action:action.action,estimate:estimateReceiverHandoff(t,id,options,cache)}:undefined;
}
/** Enumerate real, legal actor sequences for one pass and one handoff.
 * Tactical estimates are multiplied conditionally. Native heuristic results
 * with repeated actors are NOT executable plans. The second action must be
 * revalidated against the actual resulting state before execution. */
export function receiverRelayPlans(t:TurnState,id:string,order:ReceiverRelayOrder,options:ReceiverPassOptions={},cache=new ReachCache()):readonly ReceiverRelayPlan[]{
 if(t.activation||!t.resources.pass||!t.resources.handoff||t.match.ball.kind!=="carried")return [];
 const carrierId=t.match.ball.playerId,carrier=t.match.players.find(p=>p.id===carrierId),receiver=t.match.players.find(p=>p.id===id);
 if(!carrier?.position||!receiver?.position||carrierId===id||carrier.side!==t.match.activeSide||receiver.side!==carrier.side||!hands(carrier)||!hands(receiver)||receiver.posture!=="standing")return [];
 const firstKind=order==="pass-then-handoff"?"pass":"handoff",secondKind=firstKind==="pass"?"handoff":"pass";
 const result:ReceiverRelayPlan[]=[];
 for(const relay of t.match.players){
  if(relay.id===carrierId||relay.id===id||!availableRelay(relay,t,options))continue;
  const first=single(t,relay.id,firstKind,options,cache);
  if(!first||first.estimate<=0)continue;
  const after=relayAfterFirstSuccess(t,first.action);
  const second=single(after,id,secondKind,options,cache);
  if(!second||second.estimate<=0)continue;
  result.push({order,carrierId,relayId:relay.id,receiverId:id,first:first.action,second:second.action,firstEstimate:first.estimate,secondEstimate:second.estimate,probability:first.estimate*second.estimate});
 }
 return result.sort((a,b)=>b.probability-a.probability||a.relayId.localeCompare(b.relayId));
}
export function chooseReceiverRelay(t:TurnState,id:string,order:ReceiverRelayOrder,options:ReceiverPassOptions={},cache=new ReachCache()):ReceiverRelayPlan|undefined{
 return receiverRelayPlans(t,id,order,options,cache)[0];
}

export type ReceiverRelayTacticalEstimate=Readonly<{
 order:ReceiverRelayOrder;firstActorId:string;intermediateId:string;receiverId:string;
 firstEstimate:number;secondEstimate:number;probability:number;
 executableActors:boolean;
}>;
/** Independent two-step tactical estimate on hypothetical possessions of the
 * unchanged board. This admits repeated identities only as numeric states.
 * It MUST NOT be converted into a macro action or bypass the actual plan gate.
 * Tie order and threatened-board cases are separately measured. */
export function estimateReceiverRelayTactical(t:TurnState,id:string,order:ReceiverRelayOrder,options:ReceiverPassOptions={},cache=new ReachCache()):ReceiverRelayTacticalEstimate|undefined{
 const ball=t.match.ball;
 if(ball.kind!=="carried")return undefined;
 const carrier=t.match.players.find(p=>p.id===ball.playerId),receiver=t.match.players.find(p=>p.id===id);
 if(!carrier?.position||!receiver?.position||carrier.side!==t.match.activeSide||receiver.side!==carrier.side)return undefined;
 const first=order==="pass-then-handoff"?estimateVirtualReceiverPass:estimateVirtualReceiverHandoff;
 const second=order==="pass-then-handoff"?estimateVirtualReceiverHandoff:estimateVirtualReceiverPass;
 let best:ReceiverRelayTacticalEstimate|undefined;
 for(const intermediate of t.match.players){
  // The handoff-then-pass estimate selects a passer other than the final
  // receiver. Unlike the reverse order, a receiver-as-own-passer is not
  // a candidate in the observed reference matrix.
  if(order==="handoff-then-pass"&&intermediate.id===id)continue;
  if(intermediate.side!==carrier.side||!intermediate.position||intermediate.used||intermediate.posture!=="standing"||intermediate.distracted)continue;
  const a=first(t,intermediate.id,options,cache);
  if(a<=0)continue;
  const next:TurnState={...t,match:{...t.match,ball:{kind:"carried",playerId:intermediate.id}}};
  const b=second(next,id,options,cache),probability=a*b;
  if(probability<=0)continue;
  const executableActors=new Set([carrier.id,intermediate.id,id]).size===3&&hands(intermediate)&&hands(receiver)&&receiver.posture==="standing";
  if(!best||probability>best.probability+1e-12)best={order,firstActorId:carrier.id,intermediateId:intermediate.id,receiverId:id,firstEstimate:a,secondEstimate:b,probability,executableActors};
 }
 return best;
}
