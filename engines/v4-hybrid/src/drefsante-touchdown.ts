import type {TurnState} from "./activation.js";
import type {Player,MatchState,Position} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import type {MacroAction} from "./lugl-actions.js";
import {acceptsCarrierTouchdown} from "./drefsante-tactical-context.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";

export type NativeTouchdownProposal=Readonly<{
 square:Position;playerId:string;probability:number;
 action:MacroAction;contacts:number;friendlyZones:number;
 friendlyAvailable:number;
 // Native compares incumbent supports with a differently ordered filter.
 incumbentFriendlyZones:number;incumbentFriendlyAvailable:number;
}>;
/** SquareSafetyWithProbabilityToReachIt.getBestSquareToTouchdown:
 * an increase always wins; within strictly .01 below current probability
 * the native asymmetric support/contact tie test may replace the incumbent.
 * Two certain paths retain input order. */
export function bestNativeTouchdown(candidates:readonly NativeTouchdownProposal[]):NativeTouchdownProposal|undefined{
 let best:NativeTouchdownProposal|undefined;
 for(const c of candidates){
  const p=best?.probability??0;
  if(c.probability>p){best=c;continue;}
  if(c.probability<=p-.01||!best||p>=1||c.probability>=1)continue;
  const cmp=c.friendlyAvailable-best.incumbentFriendlyAvailable||c.friendlyZones-best.incumbentFriendlyZones||best.contacts-c.contacts;
  if(cmp>0)best=c;
 }
 return best;
}
const isTD=(s:MatchState,p:Player,q:Position)=>q.x===(p.side===0?s.width-1:0);
/** Carrier-only subset of the native TD search; pass and handoff candidates,
 * earlier stalling and Throw Team-Mate priority remain separate. R2 provides
 * the legal path, including native reroll estimates. */
export function nativeCarrierTouchdownProposal(t:TurnState,options:Readonly<{blizzard?:boolean;startedPlayerIds?:ReadonlySet<string>}>= {},cache=new ReachCache()):NativeTouchdownProposal|undefined{
 const s=t.match,ball=s.ball;
 if(ball.kind!=="carried")return undefined;
 const p=s.players.find(q=>q.id===ball.playerId);
 if(!p?.position||p.side!==s.activeSide||p.used||p.posture!=="standing"||t.activation)return undefined;
 const paths=cache.drefsante(s,p.id,{blizzard:options.blizzard??false}).bestPaths;
 const candidates:NativeTouchdownProposal[]=[];
 for(const [index,n] of [...paths].sort((a,b)=>a[0]-b[0])){
  if(!isTD(s,p,n.position))continue;
  const team=s.players.filter(q=>q.id!==p.id&&q.side===p.side&&q.position&&distance(q.position,n.position)===1);
  const started=(q:Player)=>q.used||options.startedPlayerIds?.has(q.id)===true;
  const zones=team.filter(hasNativeTackleZone);
  const other=team.filter(q=>hasNativeTackleZone(q)||isTD(s,q,q.position!));
  const contacts=s.players.filter(q=>q.side!==p.side&&q.position&&distance(q.position,n.position)===1).length;
  candidates.push({square:n.position,playerId:p.id,probability:n.probability,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(n)},contacts,friendlyZones:zones.length,
   friendlyAvailable:zones.filter(q=>!started(q)||isTD(s,q,q.position!)).length,incumbentFriendlyZones:other.length,incumbentFriendlyAvailable:other.filter(q=>!started(q)).length});
 }
 return bestNativeTouchdown(candidates);
}
/** Only the scoring probability gate, not overall turn decision. */
export function acceptedNativeCarrierTouchdown(t:TurnState,options:Parameters<typeof nativeCarrierTouchdownProposal>[1]={},cache=new ReachCache()):NativeTouchdownProposal|undefined{
 const candidate=nativeCarrierTouchdownProposal(t,options,cache);
 return candidate&&acceptsCarrierTouchdown(t,candidate.probability)?candidate:undefined;
}
