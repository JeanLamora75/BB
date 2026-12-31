import type {TurnState} from "./activation.js";
import type {Player,Position} from "./state.js";
import {ReachCache} from "./reach-cache.js";
import {chooseReceiverPass,estimateReceiverPass,type ReceiverPassOptions} from "./receiver-pass.js";
import {chooseReceiverHandoff,estimateReceiverHandoff} from "./receiver-handoff.js";
import {receiverRelayPlans,estimateReceiverRelayTactical,type ReceiverRelayPlan} from "./receiver-relay.js";

const hands=(p:Player)=>!p.skills.some(s=>s.replace(/ /g,"").toLowerCase()==="nohands");
const kinds=["pass","handoff","pass-then-handoff","handoff-then-pass"] as const;
export type ReceiverTransferKind=typeof kinds[number];
export type ReceiverAcquisitionEstimate=Readonly<{
 probability:number;receiverLocation:Position|null;
 alternatives:Readonly<Record<ReceiverTransferKind,number>>;
 bestKinds:readonly ReceiverTransferKind[];
 alreadyCarried:boolean;
}>;
/** Numeric acquisition only. The reference returns a probability and a square,
 * not a selected action. Retain all equal maxima instead of inventing its
 * tie break. Virtual estimates must never authorize a transfer. */
export function estimateReceiverAcquisition(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache()):ReceiverAcquisitionEstimate{
 const alternatives:Record<ReceiverTransferKind,number>={pass:0,handoff:0,"pass-then-handoff":0,"handoff-then-pass":0};
 const empty={probability:0,receiverLocation:null,alternatives,bestKinds:[],alreadyCarried:false};
 const receiver=t.match.players.find(p=>p.id===id);
 if(!receiver?.position||receiver.side!==t.match.activeSide||receiver.posture!=="standing"||!hands(receiver)||t.match.ball.kind!=="carried")return empty;
 if(t.match.ball.playerId===id)return {...empty,probability:1,alreadyCarried:true};
 const carrierId=t.match.ball.playerId,carrier=t.match.players.find(p=>p.id===carrierId);
 if(!carrier?.position||carrier.side!==receiver.side)return empty;
 alternatives.pass=estimateReceiverPass(t,id,options,cache)?.probability??0;
 alternatives.handoff=estimateReceiverHandoff(t,id,options,cache);
 let location=receiver.position,highest=Math.max(alternatives.pass,alternatives.handoff);
 for(const order of ["pass-then-handoff","handoff-then-pass"] as const){
  const relay=estimateReceiverRelayTactical(t,id,order,options,cache);
  alternatives[order]=relay?.probability??0;
  // The aggregate exposes the first receiving square when a relay strictly
  // improves on the direct alternatives, not the final destination.
  if(relay&&relay.probability>highest+1e-12){
   highest=relay.probability;
   location=t.match.players.find(p=>p.id===relay.intermediateId)?.position??location;
  }
 }
 const probability=Math.max(...Object.values(alternatives));
 return {probability,receiverLocation:location,alternatives,
  bestKinds:probability>0?kinds.filter(k=>Math.abs(alternatives[k]-probability)<1e-12):[],alreadyCarried:false};
}
type DirectAction=NonNullable<ReturnType<typeof chooseReceiverPass>>["action"]|NonNullable<ReturnType<typeof chooseReceiverHandoff>>["action"];
export type ReceiverTransferCandidate=Readonly<{
 kind:"pass"|"handoff";first:DirectAction;probability:number;
}>|Readonly<{
 kind:ReceiverRelayPlan["order"];first:ReceiverRelayPlan["first"];probability:number;relay:ReceiverRelayPlan;
}>;
/** Independent V4 policy: rank only available real candidates by tactical
 * score. Prefer a single transfer on ties; stable ordering otherwise.
 * This tie policy is not claimed to be a native action-order observation.
 * For relays, revalidate the second action after actual first-leg resolution. */
export function rankReceiverTransfers(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache()):readonly ReceiverTransferCandidate[]{
 if(t.activation||t.match.ball.kind!=="carried"||t.match.ball.playerId===id)return [];
 const carrierId=t.match.ball.playerId,carrier=t.match.players.find(p=>p.id===carrierId);
 const receiver=t.match.players.find(p=>p.id===id);
 if(!carrier||!receiver||!hands(carrier)||!hands(receiver)||receiver.posture!=="standing")return [];
 const candidates:ReceiverTransferCandidate[]=[];
 const pass=chooseReceiverPass(t,id,options,cache);
 if(pass&&pass.probability>0)candidates.push({kind:"pass",first:pass.action,probability:pass.probability});
 const handoff=chooseReceiverHandoff(t,id,options,cache);
 if(handoff){const p=estimateReceiverHandoff(t,id,options,cache);if(p>0)candidates.push({kind:"handoff",first:handoff.action,probability:p});}
 for(const order of ["pass-then-handoff","handoff-then-pass"] as const)
  for(const plan of receiverRelayPlans(t,id,order,options,cache))
   candidates.push({kind:order,first:plan.first,probability:plan.probability,relay:plan});
 return candidates.sort((a,b)=>Math.abs(a.probability-b.probability)>1e-12?b.probability-a.probability:kinds.indexOf(a.kind)-kinds.indexOf(b.kind)||a.first.targetId.localeCompare(b.first.targetId));
}
export function chooseReceiverTransfer(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache()):ReceiverTransferCandidate|undefined{
 return rankReceiverTransfers(t,id,options,cache)[0];
}
