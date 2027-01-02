import {stabArmorModifier,bombPassModifier} from "./drefsante-special-modifiers.js";
import type {TurnState} from "./activation.js";
import type {Player,Position,MatchState} from "./state.js";
import {onPitch} from "./state.js";
import {distance} from "./move-checks.js";
import {nativeCarrierInBorder} from "./drefsante-carrier-stage.js";
import {estimateNativeCombat,hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {luglPassBand,type MacroAction} from "./lugl-actions.js";
import {agilityTarget,probability} from "./dice.js";
import {tackleZones} from "./move-checks.js";
import {disturbingPresence,estimateTacticalInterception,transferRetry} from "./receiver-transfer-skills.js";
import {tacticalScatterReturnEstimate} from "./receiver-pass.js";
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
  if(s.action||!t.activation||t.match.ball.kind!=="loose"&&!t.activation.bloodLustActive)return s;
  const a=t.activation,p=t.match.players.find(p=>p.id===a.playerId);
  if(!p?.position||p.used||p.posture!=="standing"||p.side!==t.match.activeSide)return s;
  if(a.bloodLustActive){
   const bite=selectNativeLooseBloodLust(t,p,options,cache);
   if(bite)return {...s,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(bite.node)},exclusions:new DrefsanteDecisionExclusions(s.exclusions.getExceptions())};
  }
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
   const candidates=[...reach.bestPaths.values()].filter(n=>n.steps>0&&n.probability>0&&!nativeCarrierInBorder(board,p,n.position)&&!board.players.some(e=>e.id!==p.id&&e.position&&distance(e.position,n.position)===1));
   candidates.sort((a,b)=>Math.round(b.probability*10000)-Math.round(a.probability*10000)||a.steps-b.steps||index(board,a.position)-index(board,b.position));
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
   const ko=armour(b.av-stabArmorModifier(skill(a,"Stakes"),b.rosterTeam))*survival;if(!ko)return;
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

/** Native foul modifier evaluates the current board around the prone target
 * before movement. Guard does not waive the opposing-zone restriction. */
export function nativeLooseFoulOdds(t:TurnState,a:Player,b:Player,bribes=0){
 const board=t.match;
 let modifier=0;
 for(const p of board.players)if(p.id!==a.id&&p.id!==b.id&&hasNativeTackleZone(p)&&distance(p.position!,b.position!)===1&&!board.players.some(e=>e.side!==p.side&&hasNativeTackleZone(e)&&distance(e.position!,p.position!)===1))
  modifier+=p.side===a.side?1:-1;
 const breakArmor=armour(b.av-modifier-Number(skill(a,"DirtyPlayer"))-(skill(a,"Chainsaw")?3:0))*(skill(a,"Chainsaw")?5/6:1);
 return {breakArmor,ejection:bribes>0?0:(skill(a,"SneakyGit")?0:1/6)+breakArmor/6};
}
export function createNativeLooseFoulStage(rise:NativeDecisionStage,options:NativeLooseApproachOptions&{playerValue:(p:Player)=>number;bribes?:number},cache=new ReachCache()):NativeDecisionStage{
 return (t,s)=>{
  if(s.action||t.activation||!t.resources.foul)return s;
  const board=t.match,finalTurn=board.turns[board.activeSide]===8&&board.half===2,last=board.turns.every(n=>n===8);
  const ball=board.ball.kind==="loose"?board.ball.position:board.ball.kind==="carried"?board.players.find(p=>p.id===(board.ball.kind==="carried"?board.ball.playerId:""))?.position:undefined;
  let best:{a:Player;b:Player;n:ReachNode;breakArmor:number;ejection:number}|undefined;
  for(const b of board.players)if(b.side!==board.activeSide&&b.position&&b.posture!=="standing"){
   for(const a of board.players){
    if(!available(t,a)||(finalTurn?!s.exclusions.allows(a.id,"move"):!s.exclusions.allows(a.id,"block"))||!finalTurn&&options.playerValue(a)>60000&&!skill(a,"DirtyPlayer"))continue;
    if(!last&&distance(a.position!,b.position)!==1&&ball&&distance(a.position!,ball)===1)continue;
    let n:ReachNode|undefined;
    if(distance(a.position!,b.position)===1&&a.posture==="standing")n={position:a.position!,steps:0,probability:1,previous:null};
    else{
     const {reach,budget}=reachFor(t,a,cache,options.blizzard);
     const possible=neighbours(board,b.position).flatMap(q=>{const k=index(board,q),v=selectDrefsanteBlitzPath(reach.bestPaths.get(k),reach.alternatives.get(k)??[],budget);return v&&v.steps<budget?[v]:[];});
     possible.sort((x,y)=>y.probability-x.probability||x.steps-y.steps||index(board,x.position)-index(board,y.position));n=possible[0];
    }
    if(!n)continue;
    const odds=nativeLooseFoulOdds(t,a,b,options.bribes);const c={a,b,n,...odds};
    if(!best||c.ejection<best.ejection||c.ejection===best.ejection&&(c.breakArmor>best.breakArmor||c.breakArmor===best.breakArmor&&(options.playerValue(b)>options.playerValue(best.b)||options.playerValue(b)===options.playerValue(best.b)&&n.steps<best.n.steps)))best=c;
   }
  }
  if(!best||!last&&best.n.probability*best.breakArmor<=2*(1-best.n.probability+best.n.probability*best.ejection))return s;
  const next=rise(t,s);return next.action?next:withAction(next,{kind:"foul",playerId:best.a.id,targetId:best.b.id,path:reconstructReachEdges(best.n)});
 };
}
/** Bomb square comparator follows native possession preference, enemy
 * count, friendly count, then the native four-decimal probability score
 * when allies are exposed. A bomb is not a pass of the match ball. */
export function selectNativeBombTarget(board:MatchState,a:Player,options:NativeLooseApproachOptions={}):Position|undefined{
 if(!a.position)return undefined;
 const carrier=board.ball.kind==="carried"?board.players.find(p=>p.id===(board.ball.kind==="carried"?board.ball.playerId:"")):undefined;
 const possession=carrier?(carrier.side===a.side?"own":"opponent"):"loose";
  const origin=a.position,ball=board.ball.kind==="loose"?board.ball.position:board.ball.kind==="carried"?board.players.find(p=>p.id===(board.ball.kind==="carried"?board.ball.playerId:""))?.position:undefined;
  const count=(q:Position,own:boolean)=>board.players.filter(p=>p.position&&(p.side===a.side)===own&&distance(p.position,q)<=1).length;
  const impact=(q:Position)=>{
   const p=board.players.find(p=>p.position&&distance(p.position,q)===0);
   const survive=estimateTacticalInterception(board,a,origin,q).survival;
   if(!p)return Math.round(.5*survive*10000);
   const band=luglPassBand(origin,q)!;
   const tz=skill(a,"NervesOfSteel")?0:tackleZones(board,a.side,origin);
   const accurate=transferRetry(probability({target:agilityTarget(a.ag),modifier:bombPassModifier(band,tz,disturbingPresence(board,a.side,origin),false,skill(a,"Accurate"),skill(a,"StrongArm"),skill(a,"ExtraArms"),skill(a,"Stunty"))}),skill(a,"Pass"),skill(a,"Pro"));
   const mod=-(skill(p,"NervesOfSteel")?0:tackleZones(board,p.side,q))+Number(skill(p,"ExtraArms"))-disturbingPresence(board,p.side,q);
   const catchP=transferRetry(probability({target:agilityTarget(p.ag),modifier:1+mod+Number(skill(p,"DivingCatch"))}),skill(p,"Catch"),skill(p,"Pro"));
   const scatter=tacticalScatterReturnEstimate(board.width,board.height,q)*transferRetry(probability({target:agilityTarget(p.ag),modifier:mod}),false,skill(p,"Pro"));
   return Math.round((1-survive*(accurate*catchP+(1-accurate)*scatter))*10000);
  };
  const border=(q:Position)=>q.x===0||q.y===0||q.x===board.width-1||q.y===board.height-1;
  const near=(q:Position)=>Number(!!ball&&distance(q,ball)<=1)*(possession==="opponent"?1:possession==="own"?-1:0);
  const squares:Position[]=[];
  for(let y=0;y<board.height;y++)for(let x=0;x<board.width;x++){const q={x,y},band=luglPassBand(origin,q);if(distance(origin,q)>0&&band!==undefined&&(!options.blizzard||band<=1))squares.push(q);}
  squares.sort((x,y)=>near(y)-near(x)||count(y,false)-count(x,false)||count(x,true)-count(y,true)||(count(x,true)?impact(y)-impact(x)||Number(border(x))-Number(border(y)):0));

 return squares[0];
}
export function createNativeLooseBombStage(options:NativeLooseApproachOptions={}):NativeDecisionStage{
 return (t,s)=>{
  if(s.action)return s;
  if(t.pendingBomb){
   const a=t.match.players.find(p=>p.id===t.pendingBomb!.holderId),q=a&&selectNativeBombTarget(t.match,a,options);
   if(!a||!q)throw new Error("bomb rethrow target missing");
   return withAction(s,{kind:"throwBomb",playerId:a.id,target:q});
  }
  if(t.activation)return s;
  const a=t.match.players.find(p=>available(t,p)&&p.posture==="standing"&&skill(p,"Bombardier")&&s.exclusions.allows(p.id,"move"));
  if(!a)return s;const q=selectNativeBombTarget(t.match,a,options);
  return q?withAction(s,{kind:"throwBomb",playerId:a.id,target:q}):s;
 };
}
/** Native movePlayerThatHasJustMoved, Blood Lust branch. The candidate
 * roster is exactly Thralls (or the current carrier), not every non-vampire.
 * Tied native optima may vary because the native adjacent set is unordered. */
export function selectNativeLooseBloodLust(t:TurnState,p:Player,options:NativeLooseApproachOptions={},cache=new ReachCache()):{thrall:Player;node:ReachNode}|undefined{
 const board=t.match,a=t.activation;if(!p.position||!a||a.playerId!==p.id||!a.bloodLustActive)return undefined;
 const carrier=board.ball.kind==="carried"?board.ball.playerId:undefined;
 const roster=board.players.filter(q=>q.id!==p.id&&q.side===p.side&&q.position&&(q.rosterType==="Thrall"||q.id===carrier));
 const reachOptions={spent:a.movementSpent,leapUsed:a.leapUsed,blizzard:options.blizzard,bloodLustRollDone:true};
 type Choice={thrall:Player;node:ReachNode};
 const rank=(c:Choice)=>{
  const q=c.node.position,h=c.thrall;
  return [Number(!nativeCarrierInBorder(board,h,q)),Number(!!h.journeyman),Number(h.posture==="stunned"),Number(h.posture!=="standing"),Number(board.players.some(e=>e.side!==h.side&&e.posture==="standing"&&e.position&&distance(e.position,q)===1)),-(h.experience??0)];
 };
 const better=(x:Choice,y:Choice)=>{
  if(x.node.probability!==y.node.probability)return x.node.probability>y.node.probability;
  const u=rank(x),v=rank(y);for(let i=0;i<u.length;i++)if(u[i]!==v[i])return u[i]!>v[i]!;
  return false;
 };
 let best:Choice|undefined;
 for(const thrall of roster){
  if(distance(p.position,thrall.position!)===1)return {thrall,node:{position:p.position,steps:0,probability:1,previous:null}};
  for(const q of neighbours(board,thrall.position!)){
   if(board.players.some(o=>o.position&&distance(o.position,q)===0))continue;
   const node=cache.getPathsToGoToSquare(board,p.id,q,reachOptions).best;if(!node||node.probability<=0)continue;
   const c={thrall,node};if(!best||better(c,best))best=c;
  }
 }
 return best;
}
