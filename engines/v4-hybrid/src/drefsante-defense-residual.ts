import type {TurnState} from "./activation.js";
import type {NativeDecisionStage,NativeDecisionState} from "./drefsante-dispatch.js";
import {onPitch,type MatchState,type Position,type Player} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {nativeOpponentCanStillScore} from "./drefsante-loose-approach.js";
import {compareNativeReceiverProfiles,nativeReceiverTD} from "./drefsante-loose-receiver.js";

const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
const index=(s:MatchState,q:Position)=>q.y*s.width+q.x;
const endDistance=(s:MatchState,p:Player,q:Position)=>p.side===0?s.width-1-q.x:q.x;
const carrier=(t:TurnState)=>{const b=t.match.ball;return b.kind==="carried"?t.match.players.find(p=>p.id===b.playerId&&p.position&&p.side!==t.match.activeSide):undefined;};
const adjacent=(s:MatchState,q:Position,side:number)=>s.players.filter(p=>p.side===side&&p.position&&distance(p.position,q)===1);
const occupied=(s:MatchState,q:Position)=>s.players.some(p=>p.position&&distance(p.position,q)===0);
const own=(t:TurnState)=>t.match.players.filter(p=>p.side===t.match.activeSide&&p.position&&!p.used&&p.posture!=="stunned"&&(!t.activation||t.activation.playerId===p.id));
const last=(t:TurnState)=>t.match.turns[0]===8&&t.match.turns[1]===8;
function reach(t:TurnState,p:Player,cache:ReachCache,blizzard?:boolean){
 const s=t.match,spent=(t.activation?.playerId===p.id?t.activation.movementSpent:0)+(p.posture==="prone"&&!skill(p,"JumpUp")?3:0);
 const snapshot=p.posture==="prone"?{...s,players:s.players.map(x=>x.id===p.id?{...x,posture:"standing" as const}:x)}:s;
 return cache.drefsante(snapshot,p.id,{spent,blizzard,leapUsed:t.activation?.leapUsed}).bestPaths;
}
function action(s:NativeDecisionState,p:Player,n:ReachNode):NativeDecisionState{
 return {...s,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(n)},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
}
function canScore(s:MatchState,p:Player){
 if(!p.position||p.ma<=0||p.posture==="stunned"||skill(p,"NoHands"))return false;
 return nativeReceiverTD(s,{...p,used:false},p.position,false).turns===0;
}
function compareBlocker(a:Player,b:Player){
 const diff=(n:string)=>Number(skill(b,n))-Number(skill(a,n));
 let cmp=diff("Chainsaw")||b.st-a.st;
 for(const n of ["Block","Dodge","Guard","FoulAppearance","MultipleBlock","MightyBlow","ThickSkull","Claws","Stab","Juggernaut","PilingOn","Stakes","StandFirm","Wrestle"])cmp ||= diff(n);
 for(const n of ["ReallyStupid","BoneHead","TakeRoot","KickOffReturn","Leader"])cmp ||= -diff(n);
 cmp ||= a.ag-b.ag;
 for(const n of ["Pass","Bombardier","Accurate","ExtraArms","SafeThrow","SureHands","TwoHeads","NervesOfSteel","Catch","Loner"])cmp ||= -diff(n);
 return cmp||diff("Pro")||(b.experience??0)-(a.experience??0);
}
export function createNativeMarkReceiverStage(blizzard?:boolean,cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,threshold:number):NativeDecisionState=>{
  const c=carrier(t),board=t.match;
  if(s.action||!c||last(t)||canScore(board,c)||!nativeOpponentCanStillScore(t))return s;
  const potential=board.players.filter(p=>p.side===c.side&&p.id!==c.id&&p.posture==="standing"&&distance(p.position!,c.position!)!==1&&canScore(board,p));
  const actors=own(t).filter(p=>!potential.some(r=>distance(p.position!,r.position!)===1)).sort(compareBlocker);
  const receivers=potential.filter(p=>!adjacent(board,p.position!,board.activeSide).some(hasNativeTackleZone)).sort((a,b)=>-compareNativeReceiverProfiles(a,b));
  let best:{p:Player;n:ReachNode;r:Player}|undefined,prob=threshold;
  for(const r of receivers)for(const p of actors){
   const paths=reach(t,p,cache,blizzard);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const q={x:r.position!.x+dx,y:r.position!.y+dy};
    if(!(dx||dy)||!onPitch(board,q)||occupied(board,q))continue;
    const n=paths.get(index(board,q));if(!n||n.probability<prob)continue;
    const better=!best||endDistance(board,p,q)>endDistance(board,p,best.n.position)||endDistance(board,p,q)===endDistance(board,p,best.n.position)&&q.y===r.position!.y;
    if(n.probability>prob||n.probability===prob&&better){best={p,n,r};prob=n.probability;}
   }
  }
  return best&&prob===1?action(s,best.p,best.n):s;
 };
}
export function nativeDefensiveSquares(s:MatchState,c:Player,radius:number):Position[]{
 if(!Number.isInteger(radius)||radius<1||!c.position||radius>c.ma)return [];
 const {x,y}=c.position,sign=s.activeSide===0?-1:1,qs:Position[]=[];
 const add=(q:Position)=>{if(onPitch(s,q))qs.push(q);};
 add({x:x+sign*radius,y});
 for(let k=1;k<=radius;k++){add({x:x+sign*radius,y:y-k});add({x:x+sign*radius,y:y+k});}
 for(let k=1;k<=radius;k++){if(radius===1||radius===2&&k>1)break;add({x:x+sign*(radius-k),y:y-radius});add({x:x+sign*(radius-k),y:y+radius});}
 return qs;
}
export function createNativeImproveDefenseStage(rise:NativeDecisionStage,blizzard?:boolean,cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,threshold:number):NativeDecisionState=>{
  const board=t.match,c=carrier(t);
  if(s.action||!c||last(t)||!nativeOpponentCanStillScore(t))return s;
  const d=endDistance(board,c,c.position!),reserved:Player[]=[];
  const freeCover=(q:Position)=>adjacent(board,q,board.activeSide).some(p=>!adjacent(board,p.position!,c.side).some(hasNativeTackleZone));
  for(let r=1;r<c.ma&&r<=d&&(Math.floor(d/c.ma)<=2||r<=3);r++){
   const squares=nativeDefensiveSquares(board,c,r);
   for(const q of squares){const p=board.players.find(p=>p.side===board.activeSide&&p.position&&distance(p.position,q)===0&&p.posture!=="prone"&&!p.used);if(p)reserved.push(p);}
   s.exclusions.addExceptionsButNotForBlock(reserved,"Player already at right location");
   const eligible=squares.filter(q=>{
    if(q.x===0||q.y===0||q.x===board.width-1||q.y===board.height-1||occupied(board,q)||adjacent(board,q,c.side).length)return false;
    const edge=q.x===1?{x:0,y:q.y}:q.x===board.width-2?{x:board.width-1,y:q.y}:q.y===1?{x:q.x,y:0}:q.y===board.height-2?{x:q.x,y:board.height-1}:undefined;
    return !freeCover(q)||!!edge&&!freeCover(edge);
   }).sort((a,b)=>Math.abs(a.x-c.position!.x)+Math.abs(a.y-c.position!.y)-Math.abs(b.x-c.position!.x)-Math.abs(b.y-c.position!.y));
   for(const q of eligible){
    let best:{p:Player;n:ReachNode}|undefined;
    for(const p of own(t)){
     if(!s.exclusions.allows(p.id,"receive")||distance(p.position!,c.position!)===1)continue;
     const n=reach(t,p,cache,blizzard).get(index(board,q));
     if(!n||n.probability<=threshold)continue;
     if(!best||n.probability>best.n.probability||n.probability===best.n.probability&&distance(p.position!,q)>distance(best.p.position!,q))best={p,n};
    }
    if(!best)continue;
    if(best.n.probability<.99){s.exclusions.addException(best.p,"Player will improve defensive position -> we do not simply rise him up");s=rise(t,s);s.exclusions.release(best.p.id);if(s.action)return s;}
    return action(s,best.p,best.n);
   }
  }
  return s;
 };
}
