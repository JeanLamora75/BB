import type {TurnState} from "./activation.js";
import type {Player,Position} from "./state.js";
import {agilityTarget,probability} from "./dice.js";
import {distance,tackleZones} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import type {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {transferRetry,disturbingPresence} from "./receiver-transfer-skills.js";
import type {MacroPath} from "./lugl-actions.js";

export type ReceiverHandoffOptions=Readonly<{rain?:boolean;blizzard?:boolean;exclusions?:DrefsanteDecisionExclusions}>;
export type ReceiverHandoff=Readonly<{
 action:Readonly<{kind:"handoff";playerId:string;targetId:string;path:MacroPath}>;
 movementProbability:number;
 catchProbability:number;
 probability:number;
}>;
const has=(p:Player,name:string)=>p.skills.some(skill=>skill.replace(/ /g,"").toLowerCase()===name.toLowerCase());

/** Intrinsic successful reception of an accurate handoff. This is a local
 * BB2016 rules estimate, not the probability of retaining possession after
 * a failed catch/bounce, and does not assume a team reroll. */
export function ordinaryHandoffCatch(t:TurnState,receiver:Player,options:ReceiverHandoffOptions={}):number{
 if(!receiver.position||receiver.posture!=="standing"||has(receiver,"NoHands"))return 0;
 const zones=has(receiver,"NervesOfSteel")?0:tackleZones(t.match,receiver.side,receiver.position);
 const p=probability({target:agilityTarget(receiver.ag),modifier:1-zones-Number(options.rain??false)+Number(has(receiver,"ExtraArms"))-disturbingPresence(t.match,receiver.side,receiver.position)});
 return transferRetry(p,has(receiver,"Catch"),has(receiver,"Pro"));
}

type HandoffApproach=Readonly<{path:MacroPath;movementProbability:number}>;
function carrierAndReceiver(t:TurnState,receiverId:string,allowSelf=false){
 if(t.match.ball.kind!=="carried")return undefined;
 const ball=t.match.ball;
 const carrier=t.match.players.find(p=>p.id===ball.playerId),receiver=t.match.players.find(p=>p.id===receiverId);
 if(!carrier?.position||!receiver?.position||(!allowSelf&&carrier.id===receiver.id)||carrier.side!==t.match.activeSide||receiver.side!==carrier.side||carrier.used||carrier.posture!=="standing"||carrier.distracted||["BoneHead","ReallyStupid","WildAnimal","TakeRoot","BloodLust","BallAndChain"].some(k=>has(carrier,k)))return undefined;
 return {carrier,receiver};
}
function handoffApproaches(t:TurnState,carrier:Player,receiver:Player,options:ReceiverHandoffOptions,cache:ReachCache,allRetained=false):HandoffApproach[]{
 if(!carrier.position||!receiver.position)return [];
 const target=receiver.position,goal=(q:Position)=>carrier.side===0?q.x===t.match.width-1:q.x===0;
 const approaches:HandoffApproach[]=[];
 const consider=(q:Position,path:MacroPath,movementProbability:number,cost:number)=>{
  if(distance(q,target)!==1||movementProbability<=0||path.some(e=>goal(e.destination)))return;
  approaches.push({path,movementProbability});
 };
 consider(carrier.position,[],1,0);
 const routes=cache.drefsante(t.match,carrier.id,{blizzard:options.blizzard??false});
 const nodes=allRetained?[...routes.bestPaths.values(),...[...routes.alternatives.values()].flat()]:[...routes.bestPaths.values()];
 for(const node of nodes)if(distance(node.position,target)===1)
  consider(node.position,reconstructReachEdges(node),node.probability,node.steps);
 return approaches;
}
function bestHandoffApproach(t:TurnState,carrier:Player,receiver:Player,options:ReceiverHandoffOptions,cache:ReachCache):HandoffApproach|undefined{
 let best:HandoffApproach|undefined,bestCost=Infinity;
 for(const a of handoffApproaches(t,carrier,receiver,options,cache)){
  const cost=a.path.reduce((sum,e)=>sum+e.movementCost,0);
  if(!best||a.movementProbability>best.movementProbability+1e-12||Math.abs(a.movementProbability-best.movementProbability)<=1e-12&&cost<bestCost){best=a;bestCost=cost;}
 }
 return best;
}

/** Reference-compatible tactical estimate for an ordinary transfer to the named
 * square. The observed estimate omits receiver marking and physical eligibility.
 * It deliberately returns a number, never an executable action. */
function evaluateReceiverHandoff(t:TurnState,receiverId:string,options:ReceiverHandoffOptions,cache:ReachCache,allowSelf:boolean):number{
 const pair=carrierAndReceiver(t,receiverId,allowSelf);
 if(!pair)return 0;
 const {carrier,receiver}=pair;
 const route=bestHandoffApproach(t,carrier,receiver,options,cache);
 if(!route)return 0;
 // The hypothetical self-reception retains the marking modifier on its
 // original square; ordinary transfers to another actor omit it in this
 // tactical estimator. No self-transfer macro is emitted.
 const selfZones=carrier.id===receiver.id&&!has(receiver,"NervesOfSteel")?tackleZones(t.match,receiver.side,receiver.position!):0;
 const p=probability({target:agilityTarget(receiver.ag),modifier:1-selfZones-Number(options.rain??false)+Number(has(receiver,"ExtraArms"))-disturbingPresence(t.match,receiver.side,receiver.position!)});
 return route.movementProbability*transferRetry(p,has(receiver,"Catch"),has(receiver,"Pro"));
}

export function estimateReceiverHandoff(t:TurnState,receiverId:string,options:ReceiverHandoffOptions={},cache=new ReachCache()):number{
 return evaluateReceiverHandoff(t,receiverId,options,cache,false);
}
/** A hypothetical numeric score, never a self-transfer action. */
export function estimateVirtualReceiverHandoff(t:TurnState,receiverId:string,options:ReceiverHandoffOptions={},cache=new ReachCache()):number{
 return evaluateReceiverHandoff(t,receiverId,options,cache,true);
}

/** Physical handoff candidate: enforce action budget, reservations and legal
 * reception; tactical optimistic estimates cannot grant an action. */
export function chooseReceiverHandoff(t:TurnState,receiverId:string,options:ReceiverHandoffOptions={},cache=new ReachCache()):ReceiverHandoff|undefined{
 if(t.activation||!t.resources.handoff)return undefined;
 const pair=carrierAndReceiver(t,receiverId);
 if(!pair)return undefined;
 const {carrier,receiver}=pair;
 if(options.exclusions?.allows(carrier.id,"move")===false||options.exclusions?.allows(receiver.id,"receive")===false)return undefined;
 const catchProbability=ordinaryHandoffCatch(t,receiver,options);
 if(catchProbability<=0)return undefined;
 const route=bestHandoffApproach(t,carrier,receiver,options,cache);
 if(!route)return undefined;
 return {action:{kind:"handoff",playerId:carrier.id,targetId:receiver.id,path:route.path},movementProbability:route.movementProbability,catchProbability,probability:route.movementProbability*catchProbability};
}

/** Legal equal-probability handoff paths; actor and receiver gates are the
 * same as chooseReceiverHandoff. No reference output enters this enumeration. */
export function optimalReceiverHandoffApproaches(t:TurnState,id:string,options:ReceiverHandoffOptions={},cache=new ReachCache(),allRetained=false):readonly ReceiverHandoff[]{
 const best=chooseReceiverHandoff(t,id,options,cache),pair=carrierAndReceiver(t,id);
 if(!best||!pair)return [];
 return handoffApproaches(t,pair.carrier,pair.receiver,options,cache,allRetained)
  .filter(a=>Math.abs(a.movementProbability-best.movementProbability)<=1e-12)
  .map(a=>({...best,action:{...best.action,path:a.path},movementProbability:a.movementProbability,probability:a.movementProbability*best.catchProbability}));
}
