import type {TurnState} from "./activation.js";
import type {MacroCandidate} from "./lugl-actions.js";
import {distance} from "./move-checks.js";
import type {ReachNode} from "./reach.js";
import type {Player} from "./state.js";

export type ActorException=Readonly<{block?:boolean;receive?:boolean}>;
export type ActorRole="move"|"block"|"receive";
type Identity=string|null;
type ExclusionActor=Pick<Player,"id"|"used">;
/** ActionAndException 0.8: three independent sets and a reason map.
 * A decision stores stable V4 IDs rather than Java Player identities.
 * Its selected action (and score-position flag) belongs to A5. */
export class DrefsanteDecisionExclusions{
 private readonly exceptBlock=new Set<Identity>();
 private readonly exceptReceive=new Set<Identity>();
 private readonly reasons=new Map<Identity,string>();
 constructor(private readonly excluded=new Set<Identity>()){}
 /** Native return is true on a repeated insertion; false for new or DONE.
  * The base method also accepts null; special methods require an actor. */
 addException(player:ExclusionActor|null,reason:string):boolean{
  if(player?.used)return false;
  const id=player?.id??null,already=this.excluded.has(id);
  this.excluded.add(id);this.reasons.set(id,reason);
  return already;
 }
 addExceptionButNotForBlock(player:ExclusionActor,reason:string):void{
  if(player.used)return;
  this.addException(player,reason);this.exceptBlock.add(player.id);
 }
 addExceptionButNotForReceive(player:ExclusionActor,reason:string):void{
  if(player.used)return;
  this.addException(player,reason);this.exceptReceive.add(player.id);
 }
 /** Convenience for a V4 caller with both role exceptions. Neither a plain
  * insertion nor adding another role revokes an existing exception. */
 exclude(player:ExclusionActor,exceptions:ActorException={},reason=""):void{
  if(exceptions.block)this.addExceptionButNotForBlock(player,reason);
  if(exceptions.receive)this.addExceptionButNotForReceive(player,reason);
  if(!exceptions.block&&!exceptions.receive)this.addException(player,reason);
 }
 addExceptions(players:readonly (ExclusionActor|null)[],reason:string):void{
  for(const p of players)this.addException(p,reason);
 }
 addExceptionsButNotForBlock(players:readonly ExclusionActor[],reason:string):void{
  for(const p of players)this.addExceptionButNotForBlock(p,reason);
 }
 merge(other:DrefsanteDecisionExclusions):void{
  for(const id of other.excluded)this.excluded.add(id);
  for(const id of other.exceptBlock)this.exceptBlock.add(id);
  for(const id of other.exceptReceive)this.exceptReceive.add(id);
  for(const [id,reason] of other.reasons)this.reasons.set(id,reason);
 }
 release(id:Identity):void{
  this.excluded.delete(id);this.exceptBlock.delete(id);this.exceptReceive.delete(id);this.reasons.delete(id);
 }
 clear():void{
  this.excluded.clear();this.exceptBlock.clear();this.exceptReceive.clear();this.reasons.clear();
 }
 /** The native general getter exposes the actual Set; the other two
  * return newly allocated differences. Constructor aliases the supplied
  * general Set, without copying exception sets/reasons. */
 getExceptions():Set<Identity>{return this.excluded;}
 getExceptionsExceptBlock():Set<Identity>{return new Set([...this.excluded].filter(id=>!this.exceptBlock.has(id)));}
 getExceptionsExceptReceive():Set<Identity>{return new Set([...this.excluded].filter(id=>!this.exceptReceive.has(id)));}
 reason(id:Identity):string|undefined{return this.reasons.get(id);}
 allows(id:Identity,role:ActorRole):boolean{
  return !this.excluded.has(id)||(role==="block"&&this.exceptBlock.has(id))||
   (role==="receive"&&this.exceptReceive.has(id));
 }
}
export type BlockAvailabilityContext=Readonly<{
 phase:"play"|"blitzStarting"|"other";
 exclusions?:DrefsanteDecisionExclusions;
 /** Native nullable target list; an empty set matches no targets. */
 targetIds?:ReadonlySet<string>;
 /** UtilitiesAI boolean parameter specifically requests Stab. */
 stabOnly?:boolean;
 /** Includes native failed/attempted activation checks not in A1 state. */
 startedPlayerIds?:ReadonlySet<string>;
}>;
export type LocalBlockOpportunity=Readonly<{playerId:string;targetId:string;requiresJumpUp:boolean}>;
/** BlockUtilities.getCanBlockPlayers 0–132. Roster order is not target order:
 * the native initialized pitch returns adjacent squares row-major. */
export function drefsanteCanBlockTargets(t:TurnState,p:Player,context:BlockAvailabilityContext):readonly Player[]{
 if(context.phase==="other"||!p.position||p.used||context.startedPlayerIds?.has(p.id))return [];
 const a=t.activation;
 // Native BLOCK with zero movement and no activation rolls isn't "started".
 if(a?.playerId===p.id&&(a.kind!=="block"||a.movementSpent>0))return [];
 if(p.posture!=="standing"&&!(p.posture==="prone"&&p.skills.includes("Jump Up")))return [];
 const s=t.match;
 return s.players.filter(o=>o.side!==p.side&&o.posture==="standing"&&o.position&&distance(p.position!,o.position)===1)
  .sort((a,b)=>(a.position!.y-b.position!.y)*s.width+a.position!.x-b.position!.x);
}
/** UtilitiesAI.getPlayersAvailableForBlock + caller getProbabilitiesToBlock:
 * available roster, Stab-only filter, exclude BallAndChain, intersect targets,
 * then remove decision exclusions. Jump Up is an opportunity, not a physical
 * A1 block command. */
export function drefsanteLocalBlockOpportunities(t:TurnState,context:BlockAvailabilityContext):readonly LocalBlockOpportunity[]{
 const s=t.match,out:LocalBlockOpportunity[]=[];
 for(const p of s.players){
  if(p.side!==s.activeSide||!p.position||p.used||p.skills.includes("Ball and Chain")||
   (context.stabOnly&&!p.skills.includes("Stab"))||context.exclusions?.allows(p.id,"block")===false)continue;
  for(const o of drefsanteCanBlockTargets(t,p,context)){
   if(context.targetIds&&!context.targetIds.has(o.id))continue;
   out.push({playerId:p.id,targetId:o.id,requiresJumpUp:p.posture==="prone"});
  }
 }
 return out;
}
/** Utilities.getPossibleParcoursToPlayer offsets 337–542, BLITZ branch.
 * An acceptable best path strictly below budget-1 is returned directly.
 * Otherwise choose the HIGHEST probability among acceptable paths costing
 * strictly less than budget, first native iteration tie retained. It is not
 * a shortest-path selector. Input alternatives preserve native set order. */
export function selectDrefsanteBlitzPath(best:ReachNode|undefined,alternatives:readonly ReachNode[],budget:number):ReachNode|undefined{
 if(!best)return undefined;
 if(best.steps<budget-1)return best;
 let selected:ReachNode|undefined;
 for(const n of alternatives)if(n.steps<budget&&(!selected||n.probability>selected.probability))selected=n;
 return selected;
}
/** Generic normal block/blitz branch uses the block exception set
 * (DrefsanteAI.blockOrBlitzAction 68–162). The specialized Stab blitz uses
 * general exclusions (blockOrBlitzStabAction 42–59), to be orchestrated at A5.
 * Reception role is explicit; branch-specific bypass remains caller policy. */
export function filterDrefsanteCandidates(candidates:readonly MacroCandidate[],exclusions:DrefsanteDecisionExclusions):readonly MacroCandidate[]{
 return candidates.filter(({action:a})=>{
  if(a.kind==="endTurn")return true;
  if(!exclusions.allows(a.playerId,a.kind==="block"||a.kind==="jumpUpBlock"||a.kind==="blitz"?"block":"move"))return false;
  return (a.kind!=="pass"&&a.kind!=="handoff")||exclusions.allows(a.targetId,"receive");
 });
}
