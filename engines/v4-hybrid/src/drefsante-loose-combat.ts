import type {TurnState} from "./activation.js";
import {onPitch,type Player,type Position,type MatchState} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {nativeHashSetOrder} from "./drefsante-hash-order.js";
import {nativePathHash} from "./drefsante-path-hash.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {DrefsanteDecisionExclusions,selectDrefsanteBlitzPath} from "./drefsante-action-availability.js";
import {estimateNativeCombat,hasNativeTackleZone,type NativeCombatOptions} from "./drefsante-block-metrics.js";
import {chooseNativeOrdinaryCombat,collectNativeLocalCombat,compareNativeCombat,type NativeRankedCombat,type NativeCombatPreparation} from "./drefsante-ordinary-decision.js";
import {nativeBlockImprovementMap} from "./drefsante-assist-geometry.js";
import {nativeAssistGain,prepareNativeAssisters} from "./drefsante-assist-matching.js";
import {chooseNativeThrallPreparation,chooseNativeReallyStupidPreparation,chooseNativeBlockPreparation} from "./drefsante-block-preparation.js";
import type {NativeDecisionState} from "./drefsante-dispatch.js";

const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
const index=(s:MatchState,q:Position)=>q.y*s.width+q.x;
export type NativeLooseCombatOptions=Readonly<{
 blizzard?:boolean;experience?:ReadonlyMap<string,number>;
 blockOptions?:(playerId:string,targetId:string)=>NativeCombatOptions;
 prepareStrike?:NativeCombatPreparation;
}>;
type BlitzCandidate=NativeRankedCombat&Readonly<{node:ReachNode;caseHash:number;blockHash:number;squarePutKo:number}>;
/** Java Double.hashCode, including its signed 32-bit folding. */
export function nativeDoubleHash(value:number):number{
 const view=new DataView(new ArrayBuffer(8));view.setFloat64(0,value);return view.getInt32(0)^view.getInt32(4);
}
const javaComposite=(fields:readonly number[])=>fields.reduce((h,v)=>(Math.imul(h,31)+v)|0,1);
export function nativeBlitzCaseHash(square:number,pathSquares:readonly number[],leap:number|null,probability:number):number{
 return javaComposite([square,nativePathHash(pathSquares,leap),nativeDoubleHash(probability)]);
}
export function nativeBlitzBlockHash(square:number,dice:number,push:number,ko:number,turnover:number,caseHash:number):number{
 return javaComposite([square,dice,nativeDoubleHash(push),nativeDoubleHash(ko),nativeDoubleHash(turnover),caseHash]);
}
/** SquareBlockComparator uses .001 (not the actor comparator's .00001)
 * and then strength, matching gain and shortest approach. */
export function compareNativeBlitzSquares(a:BlitzCandidate,b:BlitzCandidate):number{
 const compareProbability=(x:number,y:number)=>x+.001<y?1:x>y+.001?-1:0;
 const survival=compareProbability(a.metrics.turnSurvival,b.metrics.turnSurvival);
 if(survival)return survival;
 const ko=compareProbability(a.squarePutKo,b.squarePutKo);
 if(ko)return ko;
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
    // Moving Blood Lust gate is separate from the D11 square block odds.
    // Native ProbabilitiesTool.lambda$0 accepts only Thralls without the ball.
    const feeding=n.steps>0&&skill(a,"BloodLust")?(options.blockOptions?.(a.id,b.id).bloodLustProbability??(s.players.some(p=>p.id!==a.id&&p.side===a.side&&p.position&&distance(p.position,q)===1&&p.rosterType==="Thrall"&&!(ball.kind==="carried"&&ball.playerId===p.id))?1:5/6)):1;
    const approachProbability=n.probability*feeding;
    const supportGain=()=>{
     const squares=[...nativeBlockImprovementMap(s,a,b,q,true,false)].map(([index,gain])=>({index,gain,guardOnly:false}));
     const assignments=prepareNativeAssisters(t,a.id,squares,exclusions,{blizzard:options.blizzard,experience:options.experience},cache);
     const gain=nativeAssistGain(assignments);
     if(a.id==="f"&&b.id==="b"&&s.players.some(p=>p.id==="a"&&skill(p,"BloodLust")))console.log("D12GAIN-V4",JSON.stringify({square:index(s,q),squares,assignments,gain}));
     return gain;
    };
    const path=reconstructReachEdges(n),pathSquares=path.length?[index(s,a.position),...path.slice(0,-1).map(e=>index(s,e.destination))]:[];
    const leap=path.find(e=>e.kind==="leap");
    const caseHash=nativeBlitzCaseHash(k,pathSquares,leap?index(s,leap.destination):null,n.probability);
    const blockHash=nativeBlitzBlockHash(k,odds.signedDice,odds.push,odds.putKo,odds.turnoverRisk,caseHash);
    variants.push({node:n,caseHash,blockHash,action:{kind:"blitz",playerId:a.id,targetId:b.id,path},metrics:{turnSurvival:approachProbability*odds.turnSurvival,putKo:approachProbability*odds.putKo},pathProbability:approachProbability,squarePutKo:odds.putKo,strengthDifference:odds.difference,carrier:ball.kind==="carried"&&ball.playerId===a.id,prone:a.posture==="prone",supportGain,specialized:skill(a,"BloodLust")&&feeding<1});
   }
   // Native builds a HashSet of CaseProbability, then a second HashSet
   // of SquareBlockProbability before its stable comparator. Reproduce
   // both deterministic hash orders, not geometric traversal ordering.
   const cases=nativeHashSetOrder(variants,v=>v.caseHash);
   const squares=nativeHashSetOrder(cases,v=>v.blockHash);
   const best=squares.sort(compareNativeBlitzSquares)[0];if(best)out.push(best);
  }
 }
 return out;
}
/** Native targeted branch uses the first threshold for support and second
 * for survival. General branch reverses the arguments before entering
 * getBestBlockOrBlitzAction. Re-evaluate the board after any preparation. */
export function createNativeLooseCombatStage(targeted:boolean,options:NativeLooseCombatOptions={},cache=new ReachCache(),selection?:Readonly<{targets?:(t:TurnState)=>ReadonlySet<string>;stationaryOnly?:boolean}>){
 return (t:TurnState,s:NativeDecisionState,first:number,second:number):NativeDecisionState=>{
  if(s.action)return s;
  const targetIds=selection?.targets?.(t)??(targeted?nativeBallNeighbourTargets(t):undefined);
  const collectOptions={...options,targetIds};
  const local=collectNativeLocalCombat(t,s.exclusions,collectOptions,cache);
  const blitz=selection?.stationaryOnly?[]:collectNativeLooseBlitz(t,s.exclusions,options,targetIds,cache);
  const assist=targeted?first:second,min=targeted?second:first;
  const decision=chooseNativeOrdinaryCombat([...local,...blitz],assist,min,c=>{
   const a=t.match.players.find(p=>p.id===c.action.playerId)!,b=t.match.players.find(p=>p.id===c.action.targetId)!;
   const path=c.action.kind==="blitz"?c.action.path:[],from=path.at(-1)?.destination??a.position!;
   const bestBlitzer=[...blitz].sort(compareNativeCombat).find(b=>b.action.playerId!==a.id)?.action.playerId;
   return chooseNativeBlockPreparation(t,a,b,from,c.action.kind==="blitz",min,s.exclusions,{...options,bestBlitzer,blitzPath:new Set([index(t.match,a.position!),...path.map(e=>index(t.match,e.destination))])},cache);
  },c=>{
   const prior=options.prepareStrike?.(c);
   if(prior)return prior;
   const a=t.match.players.find(p=>p.id===c.action.playerId)!;
   const path=c.action.kind==="blitz"?c.action.path:[];
   const thrall=chooseNativeThrallPreparation(t,a,s.exclusions,{blizzard:options.blizzard,destination:path.at(-1)?.destination,previous:path.length>1?path.at(-2)?.destination:path.length===1?a.position!:undefined},cache);
   if(thrall)return thrall;
   return chooseNativeReallyStupidPreparation(t,a,s.exclusions,{blizzard:options.blizzard,blitzPath:new Set(path.map(e=>index(t.match,e.destination)))},cache);
  });
  return decision?{...s,action:decision.action,exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())}:s;
 };
}
