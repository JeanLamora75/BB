import type {TurnState} from "./activation.js";
import type {Player} from "./state.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import type {MacroAction} from "./lugl-actions.js";
import {assessNativeSquareSafety} from "./drefsante-square-safety.js";
import {distance,tackleZones} from "./move-checks.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";

export type ReceiverPreparation=Readonly<
 {kind:"none"}|{kind:"reserved";playerId:string}|{kind:"positioning-required";playerId:string}
>;
const distanceToGoal=(t:TurnState,p:Player)=>p.side===0?t.match.width-1-p.position!.x:p.position!.x;
const hasCatch=(p:Player)=>p.skills.some(s=>s.toLowerCase()==="catch");

/** Independent receiver-zone policy. The ordinary observed band is expressed
 * relative to the receiver's movement allowance rather than fixture coordinates.
 * Reservations are tactical, not physical reception permissions. A preparation
 * requiring movement is reported explicitly, NOT turned into a guessed path. */
export function prepareReceiverReservation(t:TurnState,exclusions:DrefsanteDecisionExclusions,threshold:number):ReceiverPreparation{
 if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw new Error("invalid receiver threshold");
 if(t.activation||t.match.ball.kind!=="carried")return {kind:"none"};
 const ball=t.match.ball;
 const carrier=t.match.players.find(p=>p.id===ball.playerId);
 if(!carrier?.position||carrier.side!==t.match.activeSide)return {kind:"none"};
 const team=t.match.players.filter(p=>p.id!==carrier.id&&p.side===carrier.side&&p.position&&!p.used&&exclusions.allows(p.id,"move"));
 const candidates=team.filter(p=>{
  const d=distanceToGoal(t,p);
  return d<=p.ma+4&&(d<=p.ma||p.ag>=3);
 }).sort((a,b)=>Number(hasCatch(b))-Number(hasCatch(a))||distanceToGoal(t,a)-distanceToGoal(t,b)||b.ag-a.ag);
 const receiver=candidates[0];
 if(!receiver?.position)return {kind:"none"};
 const d=distanceToGoal(t,receiver);
 if(d>receiver.ma+2){
  // An adjacent support of the current carrier is not sent forward by this preparation.
  if(distance(carrier.position,receiver.position)===1)return {kind:"none"};
  return {kind:"positioning-required",playerId:receiver.id};
 }
 const reason="receiver scoring preparation";
 if(receiver.posture==="stunned"||
  (d>receiver.ma&&tackleZones(t.match,receiver.side,receiver.position)>0&&threshold>=.95)){
  exclusions.exclude(receiver,{block:true,receive:true},reason);
 }else if(d<=receiver.ma){
  exclusions.exclude(receiver,{receive:true},reason);
 }else{
  exclusions.exclude(receiver,{},reason);
 }
 return {kind:"reserved",playerId:receiver.id};
}

export type ReceiverPositioningProposal=Readonly<{
 action:Extract<MacroAction,{kind:"move"}>;probability:number;
 distanceToGoal:number;steps:number;
}>;
/** Independent movement proposal for the receiver preparation branch.
 * Seek a two-step scoring reserve, then a reliable fallback band if needed.
 * Prefer the central lane; in the fallback grade, equal candidates use stable
 * pitch order rather than a side-specific exception. Derived independently
 * from ordinary receiver observations, not a proof for threatened boards. */
export function chooseReceiverPositioning(t:TurnState,preparation:ReceiverPreparation,threshold:number,options:Readonly<{blizzard?:boolean}>={},cache=new ReachCache()):ReceiverPositioningProposal|undefined{
 if(preparation.kind!=="positioning-required"||t.activation)return undefined;
 const p=t.match.players.find(q=>q.id===preparation.playerId);
 if(!p?.position||p.used||p.posture!=="standing"||p.side!==t.match.activeSide||p.distracted)return undefined;
 const dist=(q:ReachNode["position"])=>p.side===0?t.match.width-1-q.x:q.x;
 const reserve=Math.max(0,p.ma-2),center=(t.match.height-1)/2,exposure=assessNativeSquareSafety(t.match,p.side);
 const safetyRank=(n:ReachNode)=>{
  const e=exposure.get(n.position.y*t.match.width+n.position.x);
  return e?["SAFE","CAN_BE_REACH_WITH_2_GO_FOR_IT","CAN_BE_REACH_WITH_1_GO_FOR_IT","CAN_BE_REACH","IS_IN_CONTACT"].indexOf(e.security):5;
 };
 const routes=cache.drefsante(t.match,p.id,{blizzard:options.blizzard??false}).bestPaths;
 const progress=[...routes.values()].filter(n=>n.steps>0&&n.probability>=threshold&&dist(n.position)<distanceToGoal(t,p));
 if(!progress.length)return undefined;
 const bestProbability=Math.max(...progress.map(n=>n.probability));
 const reliable=progress.filter(n=>n.probability>=bestProbability-1e-12);
 const preferred=reliable.filter(n=>dist(n.position)<=reserve);
 const closest=Math.min(...reliable.map(n=>dist(n.position)));
 const legal=preferred.length?preferred:reliable.filter(n=>dist(n.position)<=Math.max(p.ma,closest));
 const idx=(n:ReachNode)=>n.position.y*t.match.width+n.position.x;
 legal.sort((a,b)=>b.probability-a.probability||safetyRank(a)-safetyRank(b)||Math.abs(a.position.y-center)-Math.abs(b.position.y-center)||(preferred.length?a.steps-b.steps:0)||idx(a)-idx(b));
 const best=legal[0];
 return best?{action:{kind:"move",playerId:p.id,path:reconstructReachEdges(best)},probability:best.probability,distanceToGoal:dist(best.position),steps:best.steps}:undefined;
}
