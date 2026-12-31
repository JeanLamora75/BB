import type {TurnState} from "./activation.js";
import type {Player,Position,MatchState} from "./state.js";
import {onPitch} from "./state.js";
import {distance} from "./move-checks.js";
import {nativeCarrierInBorder} from "./drefsante-carrier-stage.js";
import {estimateNativeCombat,hasNativeTackleZone} from "./drefsante-block-metrics.js";
import type {MacroAction} from "./lugl-actions.js";
import {drefsanteLocalBlockOpportunities,selectDrefsanteBlitzPath} from "./drefsante-action-availability.js";
import type {ReachNode} from "./reach.js";
import type {NativeDecisionState,NativeDecisionStage} from "./drefsante-dispatch.js";
import {selectNativeLooseApproach,type NativeLooseApproachOptions} from "./drefsante-loose-approach.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
/** Native continuation after a block: do not open a second activation or
 * reset movement. D07 calls this only when no player holds the ball.
 * Blood Lust is a separate branch, not approximated by a normal move. */
export function createNativeLooseContinuationStage(options:NativeLooseApproachOptions={},cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(s.action||!t.activation||t.match.ball.kind!=="loose")return s;
  const a=t.activation,p=t.match.players.find(p=>p.id===a.playerId);
  if(!p?.position||p.used||p.posture!=="standing"||p.side!==t.match.activeSide)return s;
  if(!a.blockSpent||a.kind!=="blitz"||p.skills.some(k=>k.replace(/ /g,"").toLowerCase()==="ballandchain")||t.match.turns.every(n=>n===8))return s;
  const c=selectNativeLooseApproach(t,s,.99,options,cache,[p]);
  if(!c)return s;
  return {...s,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(c.node)},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
 };
}
/** Explicit native end-turn only after every prior branch has been invoked. */
export const nativeLooseEndTurn:NativeDecisionStage=(_t,s)=>s.action?s:{...s,action:{kind:"endTurn"}};

const skill=(p:Player,n:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===n.toLowerCase());
const index=(s:MatchState,q:Position)=>q.y*s.width+q.x;
const available=(t:TurnState,p:Player)=>p.side===t.match.activeSide&&p.position!==null&&!p.used&&p.posture!=="stunned"&&!skill(p,"BallAndChain");
const neighbours=(s:MatchState,q:Position)=>{const a:Position[]=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){const p={x:q.x+dx,y:q.y+dy};if(onPitch(s,p))a.push(p);}return a;};
const withAction=(s:NativeDecisionState,action:MacroAction):NativeDecisionState=>({...s,action,exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())});
function reachFor(t:TurnState,p:Player,cache:ReachCache,blizzard?:boolean){
 const spent=p.posture==="prone"&&!skill(p,"JumpUp")?3:0;
 const board:MatchState=p.posture==="prone"?{...t.match,players:t.match.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}:t.match;
 return {reach:cache.drefsante(board,p.id,{spent,blizzard}),budget:p.ma+(skill(p,"Sprint")?3:2)-spent,spent};
}
/** Native probabilityToBeBlocked is the maximum PutKo of adjacent standing
 * opponents. It is not a raw strength comparison. */
export function nativeLooseBlockThreat(t:TurnState,p:Player):number{
 if(!p.position)return 0;
 let threat=0;
 for(const e of t.match.players)if(e.side!==p.side&&e.position&&e.posture==="standing"&&distance(e.position,p.position)===1)
  threat=Math.max(threat,estimateNativeCombat(t,e,p,e.position,false).putKo);
 return threat;
}
/** Native threshold and reservation/rise sequencing. Candidate destination
 * comparator is isolated for direct differential qualification. */
export function createNativeLooseRetreatStage(rise:NativeDecisionStage,options:NativeLooseApproachOptions={},cache=new ReachCache()){
 return (t:TurnState,s:NativeDecisionState,threshold:number):NativeDecisionState=>{
  const board=t.match;if(s.action||t.activation||board.ball.kind!=="loose"||board.turns.every(n=>n===8))return s;
  const ball=board.ball.position;
  let best:{p:Player;n:ReachNode}|undefined;
  for(const p of board.players){
   if(!available(t,p)||p.posture!=="standing"||!s.exclusions.allows(p.id,"move")||distance(p.position!,ball)===1)continue;
   const threat=nativeLooseBlockThreat(t,p);if(threat<=.5)continue;
   const {reach}=reachFor(t,p,cache,options.blizzard);
   const candidates=[...reach.bestPaths.values()].filter(n=>n.steps>0&&n.probability>0&&!nativeCarrierInBorder(board,p,n.position)&&!board.players.some(e=>e.id!==p.id&&e.position&&e.side!==p.side&&distance(e.position,n.position)===1));
   candidates.sort((a,b)=>b.probability-a.probability||a.steps-b.steps||index(board,a.position)-index(board,b.position));
   const n=candidates[0];if(!n||n.probability<=1-threat||n.probability<threshold||best&&n.probability<=best.n.probability)continue;
   best={p,n};
  }
  if(!best)return s;
  s.exclusions.addException(best.p,"We will move this player from Stronger and don't want to rise up");
  const next=rise(t,s);next.exclusions.release(best.p.id);
  return next.action?next:withAction(next,{kind:"move",playerId:best.p.id,path:reconstructReachEdges(best.n)});
 };
}
const armour=(av:number)=>{let ok=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>av)ok++;return ok/36;};
/** Separate Stab strike marker retains the native BLOCK/BLITZ action type
 * without confusing its physical resolution with an ordinary hit. */
export function createNativeLooseStabStage(blitz:boolean,options:NativeLooseApproachOptions={},cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(s.action||t.activation||blitz&&!t.resources.blitz)return s;
  const board=t.match;
  let best:{action:MacroAction;survival:number;ko:number;steps:number}|undefined;
  const consider=(a:Player,b:Player,n:ReachNode,spent:number)=>{
   let survival=n.probability;
   if(skill(a,"BoneHead"))survival*=5/6;
   if(skill(a,"WildAnimal"))survival*=.5;
   if(skill(b,"FoulAppearance"))survival*=5/6;
   if(blitz&&spent+n.steps>=a.ma)survival*=skill(a,"SureFeet")?35/36:5/6;
   if(survival<.99)return;
   const ko=armour(b.av)*survival;if(!ko)return;
   const action:MacroAction=blitz?{kind:"blitz",playerId:a.id,targetId:b.id,path:reconstructReachEdges(n),strike:"stab"}:{kind:a.posture==="prone"?"jumpUpBlock":"block",playerId:a.id,targetId:b.id,strike:"stab"};
   if(!best||survival>best.survival||survival===best.survival&&(ko>best.ko||ko===best.ko&&n.steps<best.steps))best={action,survival,ko,steps:n.steps};
  };
  if(!blitz){
   for(const c of drefsanteLocalBlockOpportunities(t,{phase:"play",exclusions:s.exclusions,stabOnly:true})){
    const a=board.players.find(p=>p.id===c.playerId)!,b=board.players.find(p=>p.id===c.targetId)!;
    consider(a,b,{position:a.position!,probability:1,steps:0,previous:null},0);
   }
  }else for(const a of board.players){
   if(!available(t,a)||!skill(a,"Stab")||!s.exclusions.allows(a.id,"move"))continue;
   const {reach,budget,spent}=reachFor(t,a,cache,options.blizzard);
   for(const b of board.players)if(b.side!==a.side&&b.position&&b.posture==="standing")
    for(const q of neighbours(board,b.position)){
     if(board.players.some(p=>p.id!==a.id&&p.position&&distance(p.position,q)===0))continue;
     const k=index(board,q),n=distance(a.position!,q)===0?{position:q,steps:0,probability:1,previous:null}:selectDrefsanteBlitzPath(reach.bestPaths.get(k),reach.alternatives.get(k)??[],budget);
     if(n&&n.steps<budget)consider(a,b,n,spent);
    }
  }
  return best?withAction(s,best.action):s;
 };
}
