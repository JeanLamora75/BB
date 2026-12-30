import type {TurnState} from "./activation.js";
import type {MacroCandidate} from "./lugl-actions.js";
import {distance} from "./move-checks.js";
import type {Player} from "./state.js";

/** ActionAndException 56–143, as documented in the Drefsante 0.8 audit.
 * Reservations are decision-scoped, not properties of MatchState/Reach.
 * Exact mutation and caller semantics still require the native JAR oracle. */
export type ActorException=Readonly<{block?:boolean;receive?:boolean}>;
export type ActorRole="move"|"block"|"receive";
export class DrefsanteDecisionExclusions{
 private readonly excluded=new Map<string,ActorException>();
 exclude(playerId:string,exceptions:ActorException={}):void{
  this.excluded.set(playerId,{...exceptions});
 }
 release(playerId:string):void{this.excluded.delete(playerId);}
 clear():void{this.excluded.clear();}
 allows(playerId:string,role:ActorRole):boolean{
  const e=this.excluded.get(playerId);
  return !e||(role==="block"&&e.block===true)||(role==="receive"&&e.receive===true);
 }
}
export type BlockAvailabilityContext=Readonly<{
 phase:"play"|"blitzStarting"|"other";
 exclusions?:DrefsanteDecisionExclusions;
 targetId?:string;
 requiredSkill?:string;
 startedPlayerIds?:ReadonlySet<string>;
}>;
export type LocalBlockOpportunity=Readonly<{playerId:string;targetId:string;requiresJumpUp:boolean}>;
/** UtilitiesAI.getPlayersAvailableForBlock / BlockUtilities.getCanBlockPlayers,
 * audit-derived local availability only. A Jump Up opportunity is not yet a
 * valid ordinary A1 block command; its skill roll belongs to the rules layer. */
export function drefsanteLocalBlockOpportunities(t:TurnState,context:BlockAvailabilityContext):readonly LocalBlockOpportunity[]{
 if(context.phase==="other")return [];
 const s=t.match,out:LocalBlockOpportunity[]=[];
 const eligible=(p:Player)=>p.side===s.activeSide&&p.position!==null&&!p.used&&
  (p.posture==="standing"||(p.posture==="prone"&&p.skills.includes("Jump Up")))&&
  !context.startedPlayerIds?.has(p.id)&&t.activation?.playerId!==p.id&&
  (!context.requiredSkill||p.skills.includes(context.requiredSkill))&&
  (context.exclusions?.allows(p.id,"block")??true);
 for(const p of s.players)if(eligible(p)){
  for(const o of s.players)if(o.side!==p.side&&o.posture==="standing"&&o.position&&
   (!context.targetId||o.id===context.targetId)&&distance(p.position!,o.position)===1)
   out.push({playerId:p.id,targetId:o.id,requiresJumpUp:p.posture==="prone"});
 }
 return out;
}
/** Apply explicit decision reservations without implicit release, fallback
 * or state mutation. Tactical creation/release order is an A5 responsibility.
 * A local block exception does not grant a movement/blitz exception. */
export function filterDrefsanteCandidates(candidates:readonly MacroCandidate[],exclusions:DrefsanteDecisionExclusions):readonly MacroCandidate[]{
 return candidates.filter(({action:a})=>{
  if(a.kind==="endTurn")return true;
  if(!exclusions.allows(a.playerId,a.kind==="block"?"block":"move"))return false;
  return (a.kind!=="pass"&&a.kind!=="handoff")||exclusions.allows(a.targetId,"receive");
 });
}
