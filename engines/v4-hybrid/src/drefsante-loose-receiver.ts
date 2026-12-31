import type {TurnState} from "./activation.js";
import type {MatchState,Player,Position} from "./state.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import {DrefsanteDecisionExclusions,drefsanteLocalBlockOpportunities} from "./drefsante-action-availability.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {distance} from "./move-checks.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {nativeCarrierInBorder} from "./drefsante-carrier-stage.js";
import {selectNativeLooseApproach,type NativeLooseApproachOptions} from "./drefsante-loose-approach.js";
import {isBetterNativeReceiverPosition,chooseNativeReceiverPosition,type NativeReceiverSquare,type NativeReceiverReachCandidate} from "./drefsante-receiver-position.js";

const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
const index=(s:MatchState,q:Position)=>q.y*s.width+q.x;
const td=(s:MatchState,p:Player,q:Position)=>p.side===0?s.width-1-q.x:q.x;
const proneCost=(p:Player)=>p.posture==="prone"&&!skill(p,"JumpUp")?3:0;
const inOppZone=(s:MatchState,p:Player,q:Position)=>s.players.some(o=>o.side!==p.side&&o.position&&hasNativeTackleZone(o)&&distance(o.position,q)===1);
const reserveReason="Do not move best receiver";
/** Native ReceiverComparator: preserve its ordered skill/profile preferences. */
export function compareNativeReceiverProfiles(a:Player,b:Player):number{
 const good=(n:string)=>Number(skill(a,n))-Number(skill(b,n));
 let cmp=-good("NoHands")||-good("BallAndChain")||a.ag-b.ag;
 for(const n of ["Catch","NervesOfSteel","DivingCatch","Pro","Dodge","TwoHeads"])cmp ||= good(n);
 for(const n of ["ReallyStupid","BoneHead","TakeRoot","WildAnimal","Loner"])cmp ||= -good(n);
 return cmp||good("DumpOff")||-good("Pass")||b.st-a.st;
}
/** Native integer touchdown metric, including the prone-specific extra
 * future turn in getNumberTurnsNeeded. DONE deliberately ignores movement. */
export function nativeReceiverTD(s:MatchState,p:Player,q:Position,done:boolean):{turns:number;gfi:number}{
 const d=td(s,p,q);if(d===0)return {turns:0,gfi:0};
 if(p.ma<=0)return {turns:99,gfi:99};
 const fresh=!done&&!p.used&&p.posture!=="stunned";
 const normal=(fresh?p.ma:0)-proneCost(p),total=(fresh?p.ma+2:0)-proneCost(p);
 if(total>=d)return {turns:0,gfi:Math.max(0,d-normal)};
 const n=d-Math.max(0,normal),m=d-Math.max(0,total);
 const count=(d:number,ma:number)=>Math.ceil((d+proneCost(p))/ma)+(p.posture==="prone"?1:0);
 const turns=count(m,p.ma+(skill(p,"Sprint")?3:2)),noGfi=count(n,p.ma);
 return {turns,gfi:turns<noGfi?n-turns*p.ma:0};
}
/** Native contact projection uses geometric distance minus one, fresh GFI
 * counter, initial MA, and ignores stunned opponents. */
export function nativeReceiverContact(s:MatchState,p:Player,q:Position):{turns:number;gfi:number}{
 let turns=99,gfi=99;
 for(const o of s.players){
  if(o.side===p.side||!o.position||o.posture==="stunned"||o.ma<=0)continue;
  const d=Math.max(0,distance(o.position,q)+proneCost(o)-1),budget=o.ma+2;
  let a=Math.floor(d/budget),r=d%budget,b=a*2;
  if(r>0)b=Math.max(0,b+r-o.ma);else a--;
  if(a<turns||a===turns&&b<gfi){turns=a;gfi=b;}
 }
 return {turns:turns+1,gfi};
}
function receiverMetrics(s:MatchState,p:Player,q:Position,ball:Position):NativeReceiverSquare{
 const scoring=nativeReceiverTD(s,p,q,true),contact=nativeReceiverContact(s,p,q);
 return {actorId:p.id,turnsToTD:scoring.turns,gfiToTD:scoring.gfi,completed:p.used,prone:p.posture==="prone",
  contacts:s.players.filter(o=>o.side!==p.side&&o.position&&distance(o.position,q)===1).length,
  contactTurns:contact.turns,contactGfi:contact.gfi,distanceToTD:td(s,p,q),movement:p.ma,initialMovement:p.ma,
  actorDistanceFromBall:distance(p.position!,ball),actorDistanceFromTD:td(s,p,p.position!),
  twoSquaresFromBoard:q.x>=2&&q.x<s.width-2&&q.y>=2&&q.y<s.height-2,rowDistanceFromBall:Math.abs(q.y-ball.y),
  friendsOnRow:s.players.filter(o=>o.side===p.side&&o.id!==p.id&&o.position?.y===q.y&&distance(o.position,q)===1).length};
}
const move=(s:NativeDecisionState,p:Player,node?:ReachNode):NativeDecisionState=>({...s,action:{kind:"move",playerId:p.id,path:node?reconstructReachEdges(node):[]},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())});
function riseOne(t:TurnState,s:NativeDecisionState,p:Player):NativeDecisionState{
 return !s.action&&!p.used&&p.position&&(p.posture==="prone"||p.posture==="standing"&&p.distracted)&&!nativeCarrierInBorder(t.match,p,p.position)?move(s,p):s;
}
/** D07 loose-ball subset of riseUpPlayerBeforeToTakeRiskyAction. Its
 * opponent-marking stage is gated on own possession, so it cannot act here.
 * Stab block is injected rather than silently replaced by ordinary combat. */
export function createNativeLooseRiseStage(stabBlock:NativeDecisionStage,options:NativeLooseApproachOptions={},cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(s.action)return s;
  if(t.match.ball.kind!=="loose")throw new Error("loose rise requires loose ball");
  let next=stabBlock(t,s);if(next.action)return next;
  const actors=t.match.players.filter(p=>p.side===t.match.activeSide&&p.position&&!p.used&&next.exclusions.allows(p.id,"move")&&(p.posture==="prone"||p.posture==="standing"&&p.distracted));
  const approach=selectNativeLooseApproach(t,next,.99,options,cache,actors);
  if(approach)return move(next,approach.player,approach.node);
  for(const p of actors){next=riseOne(t,next,p);if(next.action)break;}
  return next;
 };
}
export type NativeLooseReceiverOptions=Readonly<{blizzard?:boolean;riseBeforeRisk:NativeDecisionStage}>;
/** Concrete D07 safe-receiver branch. Only .99 is the D07 call threshold;
 * below it D06 may substitute a special catcher block, a distinct branch. */
export function createNativeLooseReceiverStage(options:NativeLooseReceiverOptions,cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,threshold:number):NativeDecisionState=>{
  const board=t.match;if(s.action||board.ball.kind!=="loose"||t.activation)return s;
  if(threshold<.99)throw new Error("D07 receiver threshold below native .99");
  const ball=board.ball.position,remaining=9-board.turns[board.activeSide];
  let roster=board.players.filter(p=>p.side===board.activeSide&&p.position&&nativeReceiverTD(board,p,p.position,false).turns<remaining&&distance(p.position,ball)!==1);
  if(roster.some(p=>p.ag>=3))roster=roster.filter(p=>p.ag>=3);
  else if(roster.some(p=>p.ag>=2))roster=roster.filter(p=>p.ag>=2);
  roster=roster.filter(p=>s.exclusions.allows(p.id,"receive"));
  if(!roster.length)return s;
  const pair=(c:NativeReceiverSquare,b:NativeReceiverSquare)=>{
   const a=roster.find(p=>p.id===c.actorId)!,z=roster.find(p=>p.id===b.actorId)!;
   // Position metrics are built for the actual candidate squares below.
   return {challengerBorder:!c.twoSquaresFromBoard&&nativeCarrierInBorder(board,a,positions.get(c)!),incumbentBorderForChallenger:!b.twoSquaresFromBoard&&nativeCarrierInBorder(board,a,positions.get(b)!),receiverPreference:compareNativeReceiverProfiles(a,z),remainingTurns:remaining};
  };
  const positions=new Map<NativeReceiverSquare,Position>();
  const candidate=(p:Player,q:Position,probability:number):NativeReceiverReachCandidate=>{
   const metrics=receiverMetrics(board,p,q,ball);positions.set(metrics,q);
   return {squareId:index(board,q),metrics,probability,canScoreAfterMove:metrics.turnsToTD<remaining};
  };
  let current=candidate(roster[0]!,roster[0]!.position!,1);
  for(const p of roster.slice(1)){const c=candidate(p,p.position!,1);if(isBetterNativeReceiverPosition(c.metrics,current.metrics,pair(c.metrics,current.metrics)))current=c;}
  const cp=roster.find(p=>p.id===current.metrics.actorId)!;
  const currentZone=inOppZone(board,cp,cp.position!);
  if(current.metrics.distanceToTD<=cp.ma&&hasNativeTackleZone(cp)&&!currentZone){s.exclusions.addExceptionButNotForReceive(cp,reserveReason);return s;}
  const nodes=new Map<NativeReceiverReachCandidate,ReachNode>(),candidates:NativeReceiverReachCandidate[]=[];
  for(const p of roster){
   if(p.used||p.posture==="stunned")continue;
   const snapshot:MatchState=p.posture==="prone"?{...board,players:board.players.map(o=>o.id===p.id?{...o,posture:"standing" as const}:o)}:board;
   const reach=cache.drefsante(snapshot,p.id,{spent:proneCost(p),blizzard:options.blizzard});
   const list=[...reach.bestPaths.values()].sort((a,b)=>index(board,a.position)-index(board,b.position));
   for(const node of list){const c=candidate(p,node.position,node.probability);candidates.push(c);nodes.set(c,node);}
  }
  const picked=chooseNativeReceiverPosition(current,candidates,threshold,currentZone,pair);
  const single=(p:Player)=>p.used||!roster.some(o=>o.id!==p.id&&!o.used&&o.ag>=p.ag&&(!skill(p,"Catch")||skill(o,"Catch")));
  if(!picked.improved){
   let next=riseOne(t,s,cp);
   if(single(cp)&&nativeReceiverTD(board,cp,cp.position!,false).turns<remaining)next.exclusions.exclude(cp,{block:true,receive:true},reserveReason);
   return next;
  }
  const bp=roster.find(p=>p.id===picked.best.metrics.actorId)!,node=nodes.get(picked.best)!;
  if(board.turns[board.activeSide]===8){s.exclusions.addException(bp,"Do not move receiver last turn");return s;}
  if(td(board,bp,ball)<5&&nativeReceiverTD(board,bp,bp.position!,false).turns>1)return s;
  if(!nativeCarrierInBorder(board,bp,bp.position!)&&hasNativeTackleZone(bp)&&td(board,bp,bp.position!)-td(board,bp,node.position)<=2&&nativeReceiverTD(board,bp,bp.position!,true).turns<remaining&&!inOppZone(board,bp,bp.position!)&&drefsanteLocalBlockOpportunities(t,{phase:"play"}).length){
   if(single(bp))s.exclusions.exclude(bp,{block:true,receive:true},reserveReason);return s;
  }
  let next=s;
  if(node.probability<=.999){const inserted=!next.exclusions.addException(bp,"Do not rise up the best receiver");next=options.riseBeforeRisk(t,next);if(inserted)next.exclusions.release(bp.id);}
  if(next.action)return next;
  if(hasNativeTackleZone(bp)&&node.steps===0)return next;
  return move(next,bp,node);
 };
}
