import type {TurnState} from "./activation.js";
import {onPitch,type MatchState,type Player,type Position} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import type {MacroAction} from "./lugl-actions.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {nativeCarrierOpponentDistance} from "./drefsante-carrier-support.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";

export type NativeSecondPlayerOptions=Readonly<{
 /** Native Player.getValue: supplied by the roster adapter, not inferred from MA/AG. */
 playerValue:(p:Player)=>number;
 canMove?:(p:Player)=>boolean;
 blizzard?:boolean;
}>;
export type NativeSecondPlayer=Readonly<{
 player:Player;action:Extract<MacroAction,{kind:"move"}>;
 destinationScore:number;optimalDestinations:readonly number[];
}>;
const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
const index=(s:MatchState,p:Position)=>p.y*s.width+p.x;
function neighbours(s:MatchState,p:Position):Position[]{
 const out:Position[]=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const q={x:p.x+dx,y:p.y+dy};if((dx||dy)&&onPitch(s,q))out.push(q);
 }
 return out;
}
const at=(s:MatchState,q:Position)=>s.players.find(p=>p.position&&distance(p.position,q)===0);
function borderRejected(s:MatchState,p:Player,q:Position):boolean{
 if(skill(p,"StandFirm")||skill(p,"SideStep"))return false;
 const inward:Position[]=[];
 if(q.x===0)inward.push({x:1,y:q.y});
 if(q.x===s.width-1)inward.push({x:q.x-1,y:q.y});
 if(q.y===0)inward.push({x:q.x,y:1});
 if(q.y===s.height-1)inward.push({x:q.x,y:q.y-1});
 return inward.some(n=>at(s,n)?.side!==p.side);
}
/** Native SquareWithLowestNumberOfNeighbourgInTackleZone counts EMPTY
 * adjacent squares which themselves neighbour at least one friendly pawn.
 * Evaluate against the original board, not the projected defensive cage. */
export function nativeSecondPlayerSquareScore(s:MatchState,side:Player["side"],q:Position):number{
 return neighbours(s,q).filter(n=>!at(s,n)&&s.players.some(p=>p.side===side&&p.position&&distance(p.position,n)===1)).length;
}
/** D07 support before pickup. On equal native scores the JVM HashSet order
 * can vary with identity. V4 deliberately chooses row-major order within
 * the tied optimal set; exposes that set for differential qualification. */
export function selectNativeSecondPlayer(t:TurnState,picker:Player|undefined,exclusions:DrefsanteDecisionExclusions,options:NativeSecondPlayerOptions,cache=new ReachCache()):NativeSecondPlayer|undefined{
 const s=t.match,b=s.ball;
 if(!picker||b.kind!=="loose"||s.turns[0]===8&&s.turns[1]===8)return undefined;
 if(s.players.some(p=>p.id!==picker.id&&p.side===picker.side&&p.position&&distance(p.position,b.position)===1))return undefined;
 const squares=neighbours(s,b.position).filter(q=>!at(s,q));
 const actors: {p:Player;value:number;distance:number;paths:ReachNode[]}[]=[];
 for(const p of s.players){
  if(p.side!==picker.side||p.id===picker.id||p.used||!p.position||p.posture==="stunned"||skill(p,"BallAndChain")||!exclusions.allows(p.id,"move")||options.canMove?.(p)===false)continue;
  if(s.players.some(o=>o.side!==p.side&&hasNativeTackleZone(o)&&distance(o.position!,p.position!)===1))continue;
  const spent=p.posture==="prone"&&!skill(p,"JumpUp")?3:0;
  if(spent>p.ma+(skill(p,"Sprint")?3:2))continue;
  const snapshot:MatchState=p.posture==="prone"?{...s,players:s.players.map(o=>o.id===p.id?{...o,posture:"standing" as const}:o)}:s;
  const reach=cache.drefsante(snapshot,p.id,{spent,blizzard:options.blizzard});
  const paths=squares.flatMap(q=>{
   const n=reach.bestPaths.get(index(s,q));
   return n&&!borderRejected(s,p,q)&&Math.abs(n.probability-1)<.001?[n]:[];
  });
  if(!paths.length)continue;
  const value=options.playerValue(p);
  if(!Number.isFinite(value))throw new Error("Missing native roster player value");
  actors.push({p,value,distance:nativeCarrierOpponentDistance(s,p,p.position,true).opponentDistance,paths});
 }
 actors.sort((a,b)=>a.value-b.value||b.distance-a.distance);
 const first=actors[0];if(!first)return undefined;
 const ranked=first.paths.map(node=>({node,score:nativeSecondPlayerSquareScore(s,first.p.side,node.position)})).sort((a,b)=>a.score-b.score||index(s,a.node.position)-index(s,b.node.position));
 const best=ranked[0]!;
 return {player:first.p,destinationScore:best.score,optimalDestinations:ranked.filter(x=>x.score===best.score).map(x=>index(s,x.node.position)),action:{kind:"move",playerId:first.p.id,path:reconstructReachEdges(best.node)}};
}
export function createNativeSecondPlayerStage(options:NativeSecondPlayerOptions,cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,picker:Player|undefined):NativeDecisionState=>{
  if(s.action)return s;
  const candidate=selectNativeSecondPlayer(t,picker,s.exclusions,options,cache);
  return candidate?{...s,action:candidate.action,exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())}:s;
 };
}
