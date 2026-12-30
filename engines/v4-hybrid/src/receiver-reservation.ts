import type {TurnState} from "./activation.js";
import type {Player} from "./state.js";
import {tackleZones} from "./move-checks.js";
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
 if(d>receiver.ma+2)return {kind:"positioning-required",playerId:receiver.id};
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
