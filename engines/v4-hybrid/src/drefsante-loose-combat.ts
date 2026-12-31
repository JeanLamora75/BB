import type {TurnState} from "./activation.js";
import {onPitch,type Player,type Position,type MatchState} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {DrefsanteDecisionExclusions,selectDrefsanteBlitzPath} from "./drefsante-action-availability.js";
import {estimateNativeCombat,hasNativeTackleZone,type NativeCombatOptions} from "./drefsante-block-metrics.js";
import {chooseNativeOrdinaryCombat,collectNativeLocalCombat,compareNativeCombat,type NativeRankedCombat,type NativeCombatPreparation} from "./drefsante-ordinary-decision.js";
import {nativeBlockImprovementMap} from "./drefsante-assist-geometry.js";
import {nativeAssistGain,prepareNativeAssisters} from "./drefsante-assist-matching.js";
import {chooseNativeBlockPreparation} from "./drefsante-block-preparation.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";

const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
const index=(s:MatchState,q:Position)=>q.y*s.width+q.x;
export type NativeLooseCombatOptions=Readonly<{
 blizzard?:boolean;experience?:ReadonlyMap<string,number>;
 blockOptions?:(playerId:string,targetId:string)=>NativeCombatOptions;
 prepareStrike?:NativeCombatPreparation;
}>;
type BlitzCandidate=NativeRankedCombat&Readonly<{node:ReachNode}>;
/** SquareBlockComparator uses .001 (not the actor comparator's .00001)
 * and then strength, matching gain and shortest approach. */
export function compareNativeBlitzSquares(a:BlitzCandidate,b:BlitzCandidate):number{
 for(const k of ["turnSurvival","putKo"] as const){
  if(a.metrics[k]+.001<b.metrics[k])return 1;
  if(a.metrics[k]>b.metrics[k]+.001)return -1;
 }
 return b.strengthDifference-a.strengthDifference||b.supportGain()-a.supportGain()||a.node.steps-b.node.steps;
}
export function nativeBallNeighbourTargets(t:TurnState):ReadonlySet<string>{
 const s=t.match,ball=s.ball;
 const q=ball.kind==="loose"?ball.position:ball.kind==="carried"?s.players.find(p=>p.id===ball.playerId)?.position:undefined;
 return new Set(q?s.players.filter(p=>p.side!==s.activeSide&&hasNativeTackleZone(p)&&distance(p.position!,q)===1).map(p=>p.id):[]);
}
/** Real Reach-backed ordinary Blitz candidates for D07. A7/A8 special
 * attacks use their own decision stages, not fabricated ordinary strikes. */
export function collectNativeLooseBlitz(t:TurnState,exclusions:DrefsanteDecisionExclusions,options:NativeLooseCombatOptions={},targetIds?:ReadonlySet<string>,cache=new ReachCache()):readonly NativeRankedCombat[]{
 if(!t.resources.blitz||t.activation)return [];
 const s=t.match,ball=s.ball,out:NativeRankedCombat[]=[];
 for(const a of s.players){
  if(a.side!==s.activeSide||!a.position||a.used||a.posture==="stunned"||skill(a,"BallAndChain")||skill(a,"Chainsaw")||
   (targetIds? !exclusions.allows(a.id,"block"):exclusions.getExceptions().has(a.id)))continue;
  const spent=a.posture==="prone"&&!skill(a,"JumpUp")?3:0;
  const limit=a.ma+(skill(a,"Sprint")?3:2)-spent;if(limit<1)continue;
  const snapshot:MatchState=a.posture==="prone"?{...s,players:s.players.map(p=>p.id===a.id?{...p,posture:"standing" as const}:p)}:s;
  const reach=cache.drefsante(snapshot,a.id,{spent,blizzard:options.blizzard});
  for(const b of s.players){
   if(b.side===a.side||!b.position||b.posture!=="standing"||targetIds&&!targetIds.has(b.id))continue;
   const variants:BlitzCandidate[]=[];
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const q={x:b.position.x+dx,y:b.position.y+dy};
    if(!(dx||dy)||!onPitch(s,q)||s.players.some(p=>p.id!==a.id&&p.position&&distance(p.position,q)===0))continue;
    if(ball.kind==="loose"&&distance(ball.position,q)===0&&distance(a.position,q)!==0)continue;
    const k=index(s,q);
    const n=distance(a.position,q)===0?{position:q,steps:0,probability:1,previous:null}:selectDrefsanteBlitzPath(reach.bestPaths.get(k),reach.alternatives.get(k)??[],limit);
    if(!n||n.steps>=limit||n.probability<=0)continue;
    const odds=estimateNativeCombat(t,a,b,q,true,{blizzard:options.blizzard,gfi:spent+n.steps>=a.ma,sureFeetUsed:spent+n.steps>a.ma,...options.blockOptions?.(a.id,b.id)});
    const supportGain=()=>{
     const squares=[...nativeBlockImprovementMap(s,a,b,q,true,false)].map(([index,gain])=>({index,gain,guardOnly:false}));
     return nativeAssistGain(prepareNativeAssisters(t,a.id,squares,exclusions,{blizzard:options.blizzard,experience:options.experience},cache));
    };
    variants.push({node:n,action:{kind:"blitz",playerId:a.id,targetId:b.id,path:reconstructReachEdges(n)},metrics:{turnSurvival:n.probability*odds.turnSurvival,putKo:n.probability*odds.putKo},pathProbability:n.probability,strengthDifference:odds.difference,carrier:ball.kind==="carried"&&ball.playerId===a.id,prone:a.posture==="prone",supportGain});
   }
   const best=variants.sort(compareNativeBlitzSquares)[0];if(best)out.push(best);
  }
 }
 return out;
}
/** Native targeted branch uses the first threshold for support and second
 * for survival. General branch reverses the arguments before entering
 * getBestBlockOrBlitzAction. Re-evaluate the board after any preparation. */
export function createNativeLooseCombatStage(targeted:boolean,options:NativeLooseCombatOptions={},cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,first:number,second:number):NativeDecisionState=>{
  if(s.action)return s;
  const targetIds=targeted?nativeBallNeighbourTargets(t):undefined;
  const collectOptions={...options,targetIds};
  const local=collectNativeLocalCombat(t,s.exclusions,collectOptions,cache);
  const blitz=collectNativeLooseBlitz(t,s.exclusions,options,targetIds,cache);
  const assist=targeted?first:second,min=targeted?second:first;
  const decision=chooseNativeOrdinaryCombat([...local,...blitz],assist,min,c=>{
   const a=t.match.players.find(p=>p.id===c.action.playerId)!,b=t.match.players.find(p=>p.id===c.action.targetId)!;
   const path=c.action.kind==="blitz"?c.action.path:[],from=path.at(-1)?.destination??a.position!;
   const bestBlitzer=[...blitz].sort(compareNativeCombat).find(b=>b.action.playerId!==a.id)?.action.playerId;
   return chooseNativeBlockPreparation(t,a,b,from,c.action.kind==="blitz",min,s.exclusions,{...options,bestBlitzer,blitzPath:new Set([index(t.match,a.position!),...path.map(e=>index(t.match,e.destination))])},cache);
  },options.prepareStrike??(()=>undefined));
  return decision?{...s,action:decision.action,exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())}:s;
 };
}
