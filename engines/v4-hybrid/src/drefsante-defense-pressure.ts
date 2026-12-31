import type {TurnState} from "./activation.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import {onPitch,type MatchState,type Player,type Position} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {nativeCarrierInBorder} from "./drefsante-carrier-stage.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";

type PressureOptions=Readonly<{
 lastTeamToPlay:(t:TurnState)=>boolean;
 canReachTouchdown:(t:TurnState,carrier:Player)=>boolean;
 riseBeforeRisk:NativeDecisionStage;
 blizzard?:boolean;
}>;
const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
export function defensiveTackleZones(t:TurnState,carrier:Player):number{
 return t.match.players.filter(p=>p.side!==carrier.side&&hasNativeTackleZone(p)&&distance(p.position!,carrier.position!)===1).length;
}
type Candidate={player:Player;node:ReachNode;enemies:number;friends:number;scoreDistance:number;ballDistance:number};
/** Native comparison permits a slightly less probable path within .001
 * when its neighbouring-player counts improve. Exact ties retain the last square. */
function improves(c:Candidate,b:Candidate|undefined):boolean{
 if(!b)return true;
 const p=c.node.probability,bp=b.node.probability;
 if(!(p>bp||Math.abs(p-bp)<.001&&c.enemies<=b.enemies))return false;
 let better=c.enemies<b.enemies||p>bp;
 if(c.friends>b.friends&&!better)return false;
 better=better||c.friends<b.friends;
 if(c.scoreDistance>b.scoreDistance&&!better)return false;
 better=better||c.scoreDistance<b.scoreDistance;
 return better||c.ballDistance<=b.ballDistance;
}
function selected(s:NativeDecisionState,p:Player,path:ReturnType<typeof reconstructReachEdges>):NativeDecisionState{
 return {...s,action:{kind:"move",playerId:p.id,path},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
}
/** Pressure on the opposing ball carrier. The scoring threat is injected
 * separately because the native one-turn reach gate is not simply MA. */
export function createNativePressureStage(options:PressureOptions,cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,threshold:number,wantedMarks:number):NativeDecisionState=>{
  if(s.action)return s;
  const board=t.match,ball=board.ball;
  if(ball.kind!=="carried")return s;
  const carrier=board.players.find(p=>p.id===ball.playerId);
  if(!carrier?.position||carrier.side===board.activeSide)return s;
  const position=carrier.position;
  const marks=defensiveTackleZones(t,carrier);
  if(marks>=wantedMarks)return s;
  const last=options.lastTeamToPlay(t);
  const own=board.players.filter(p=>p.side===board.activeSide&&p.position);
  if(last&&!t.resources.blitz&&!own.some(p=>!p.used&&p.posture!=="stunned"&&distance(p.position!,position)===1))return s;
  const emergency=marks===0&&threshold<.99&&!last&&options.canReachTouchdown(t,carrier);
  const min=emergency ? .1 : threshold;
  let best:Candidate|undefined;
  for(const p of own){
   if(p.used||p.posture==="stunned"||skill(p,"BallAndChain")||!emergency&&!s.exclusions.allows(p.id,"move"))continue;
   if(distance(p.position!,position)===1){
    if(!hasNativeTackleZone(p))return selected(s,p,[]);
    s.exclusions.addExceptionButNotForBlock(p,"Do not move player next ball because it is already there");
    continue;
   }
   if(best&&Math.abs(best.node.probability-1)<=.001)continue;
   if(t.activation&&t.activation.playerId!==p.id)continue;
   const activation=t.activation?.playerId===p.id?t.activation:undefined;
   const spent=(activation?.movementSpent??0)+(p.posture==="prone"&&!skill(p,"JumpUp")?3:0);
   const snapshot:MatchState=p.posture==="prone"?{...board,players:board.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}:board;
   const reach=cache.drefsante(snapshot,p.id,{spent,blizzard:options.blizzard,leapUsed:activation?.leapUsed});
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const q:Position={x:position.x+dx,y:position.y+dy};
    if(!(dx||dy)||!onPitch(board,q)||nativeCarrierInBorder(board,p,q)||board.players.some(x=>x.position&&distance(x.position,q)===0))continue;
    const node=reach.bestPaths.get(q.y*board.width+q.x);
    if(!node||node.probability<min)continue;
    const nearby=board.players.filter(x=>x.id!==p.id&&x.position&&distance(x.position,q)===1);
    const c:Candidate={player:p,node,enemies:nearby.filter(x=>x.side!==p.side).length,friends:nearby.filter(x=>x.side===p.side).length,scoreDistance:carrier.side===0?board.width-1-q.x:q.x,ballDistance:Math.abs(q.x-position.x)+Math.abs(q.y-position.y)};
    if(improves(c,best))best=c;
   }
  }
  if(!best)return s;
  if(Math.abs(best.node.probability-1)>=.001){
   const inserted=!s.exclusions.addException(best.player,"Will bother ball carrier -> we do not simply rise him up");
   s=options.riseBeforeRisk(t,s);
   if(inserted)s.exclusions.release(best.player.id);
   if(s.action)return s;
  }
  return selected(s,best.player,reconstructReachEdges(best.node));
 };
}
