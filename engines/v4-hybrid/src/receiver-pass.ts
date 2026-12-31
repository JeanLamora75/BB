import type {TurnState} from "./activation.js";
import type {Player,Position} from "./state.js";
import {agilityTarget,probability} from "./dice.js";
import {tackleZones} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import {luglPassBand,type MacroPath} from "./lugl-actions.js";
import {luglDirs} from "./lugl-pass-geometry.js";
import {transferRetry,disturbingPresence,estimateTacticalInterception} from "./receiver-transfer-skills.js";
import {estimateReceiverHandoff,type ReceiverHandoffOptions} from "./receiver-handoff.js";

export type ReceiverPassOptions=ReceiverHandoffOptions&Readonly<{sunny?:boolean}>;
export type ReceiverPassEstimate=Readonly<{
 action:Readonly<{kind:"pass";playerId:string;targetId:string;path:MacroPath}>;
 probability:number;movementProbability:number;tacticalMovementProbability:number;accurateProbability:number;
 catchProbability:number;inaccurateReturnProbability:number;interceptionSurvival:number;band:number;
}>;
const has=(p:Player,name:string)=>p.skills.some(skill=>skill.replace(/ /g,"").toLowerCase()===name.toLowerCase());
const unsupportedThrower=(p:Player)=>["BoneHead","ReallyStupid","WildAnimal","TakeRoot","BloodLust","BallAndChain"].some(k=>has(p,k));
/** Count three independent scatter steps that return to the target without
 * crossing the pitch boundary. The native edge approximation is still studied;
 * this is an independent geometric contribution, not a physical fumble model. */
export function scatterReturnEstimate(width:number,height:number,q:Position):number{
 let count=0;
 const inside=(x:number,y:number)=>x>=0&&x<width&&y>=0&&y<height;
 for(const a of luglDirs)for(const b of luglDirs)for(const c of luglDirs){
  if(a.x+b.x+c.x!==0||a.y+b.y+c.y!==0)continue;
  if(inside(q.x+a.x,q.y+a.y)&&inside(q.x+a.x+b.x,q.y+a.y+b.y))count++;
 }
 return count/512;
}
/** Tactical reference estimate at any pitch edge: the observed boundary
 * coefficient is 10/512, independent of corner/edge orientation. This is
 * intentionally distinct from the physical three-step return geometry. */
export function tacticalScatterReturnEstimate(width:number,height:number,q:Position):number{
 return q.x===0||q.x===width-1||q.y===0||q.y===height-1?10/512:scatterReturnEstimate(width,height,q);
}
function actors(t:TurnState,id:string,allowSelf=false){
 const ball=t.match.ball;
 if(ball.kind!=="carried")return undefined;
 const carrier=t.match.players.find(p=>p.id===ball.playerId),receiver=t.match.players.find(p=>p.id===id);
 if(!carrier?.position||!receiver?.position||(!allowSelf&&carrier.id===receiver.id)||carrier.side!==t.match.activeSide||receiver.side!==carrier.side||carrier.used||carrier.posture!=="standing"||receiver.posture!=="standing"||carrier.distracted||unsupportedThrower(carrier))return undefined;
 return {carrier,receiver};
}
/** Tactical ordinary pass evaluation. The failed-accuracy contribution models
 * return-to-target only; interception is a tactical corridor estimate.
 * Team rerolls, fumbles and full ball resolution are separate layers. No Hands is deliberately not a tactical
 * estimate gate, but is enforced before emitting an executable candidate. */
function receiverPassApproaches(t:TurnState,id:string,options:ReceiverPassOptions,cache:ReachCache,allowSelf:boolean,allRetained=false):ReceiverPassEstimate[]{
 const pair=actors(t,id,allowSelf);
 if(!pair)return [];
 const {carrier,receiver}=pair,here=carrier.position!,target=receiver.position!;
 const zones=has(receiver,"NervesOfSteel")?0:tackleZones(t.match,receiver.side,target);
 const catchModifier=-zones-Number(options.rain??false)+Number(has(receiver,"ExtraArms"))-disturbingPresence(t.match,receiver.side,target);
 const accurateCatch=transferRetry(probability({target:agilityTarget(receiver.ag),modifier:1+catchModifier+Number(has(receiver,"DivingCatch"))}),has(receiver,"Catch"),has(receiver,"Pro"));
 const inaccurateReturnProbability=tacticalScatterReturnEstimate(t.match.width,t.match.height,target)*transferRetry(probability({target:agilityTarget(receiver.ag),modifier:catchModifier}),false,has(receiver,"Pro"));
 const approaches:ReceiverPassEstimate[]=[];
 const goal=(q:Position)=>carrier.side===0?q.x===t.match.width-1:q.x===0;
 const consider=(origin:Position,path:MacroPath,move:number,cost:number)=>{
  const band=luglPassBand(origin,target);
  if(band===undefined||options.blizzard&&band>1||path.some(e=>goal(e.destination)))return;
  const tz=has(carrier,"NervesOfSteel")?0:tackleZones(t.match,carrier.side,origin);
  const modifier=1-band-tz-Number(options.sunny??false)+Number(has(carrier,"Accurate"))+Number(band>0&&has(carrier,"StrongArm"))-disturbingPresence(t.match,carrier.side,origin);
  const accurateProbability=transferRetry(probability({target:agilityTarget(carrier.ag),modifier}),has(carrier,"Pass"),has(carrier,"Pro"));
  // Ordinary tactical pass approximation: each rush is counted a second
  // time. Observed for one and two rushes at successive range boundaries.
  // Leave the actual R2 movement chance intact for physical projection.
  // The added factor is unrerolled; the actual R2 path retains skill rerolls.
  const rushCount=Math.max(0,cost-carrier.ma);
  const tacticalMovementProbability=move*(options.blizzard?2/3:5/6)**rushCount;
  const interceptionSurvival=estimateTacticalInterception(t.match,carrier,origin,target,options.rain??false).survival;
  const joint=tacticalMovementProbability*interceptionSurvival*(accurateProbability*accurateCatch+(1-accurateProbability)*inaccurateReturnProbability);
  approaches.push({action:{kind:"pass",playerId:carrier.id,targetId:receiver.id,path},probability:joint,movementProbability:move,tacticalMovementProbability,accurateProbability,catchProbability:accurateCatch,inaccurateReturnProbability,interceptionSurvival,band});
 };
 consider(here,[],1,0);
 const routes=cache.drefsante(t.match,carrier.id,{blizzard:options.blizzard??false});
 const nodes=allRetained?[...routes.bestPaths.values(),...[...routes.alternatives.values()].flat()]:[...routes.bestPaths.values()];
 for(const node of nodes)consider(node.position,reconstructReachEdges(node),node.probability,node.steps);
 return approaches;
}
const pathCost=(p:MacroPath)=>p.reduce((sum,e)=>sum+e.movementCost,0);
function evaluateReceiverPass(t:TurnState,id:string,options:ReceiverPassOptions,cache:ReachCache,allowSelf:boolean):ReceiverPassEstimate|undefined{
 let best:ReceiverPassEstimate|undefined;
 for(const a of receiverPassApproaches(t,id,options,cache,allowSelf))
  if(!best||a.probability>best.probability+1e-12||Math.abs(a.probability-best.probability)<=1e-12&&pathCost(a.action.path)<pathCost(best.action.path))best=a;
 return best;
}
/** Alternative approaches with the same qualified numeric estimate. Keep
 * reference path diversity separate from the estimator's ordinary tie rule. */
export function optimalReceiverPassApproaches(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache(),allRetained=false):readonly ReceiverPassEstimate[]{
 const best=chooseReceiverPass(t,id,options,cache);
 if(!best)return [];
 return receiverPassApproaches(t,id,options,cache,false,allRetained).filter(a=>Math.abs(a.probability-best.probability)<=1e-12);
}
export function estimateReceiverPass(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache()):ReceiverPassEstimate|undefined{
 return evaluateReceiverPass(t,id,options,cache,false);
}
/** Numeric-only score for hypothetical receivers, including self. Never
 * exposes the speculative macro action to the execution layer. */
export function estimateVirtualReceiverPass(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache()):number{
 return evaluateReceiverPass(t,id,options,cache,true)?.probability??0;
}
/** Candidate gate, independent from physical projection. */
export function chooseReceiverPass(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache()):ReceiverPassEstimate|undefined{
 if(t.activation||!t.resources.pass)return undefined;
 const pair=actors(t,id);
 if(!pair||has(pair.carrier,"NoHands")||has(pair.receiver,"NoHands")||options.exclusions?.allows(pair.carrier.id,"move")===false||options.exclusions?.allows(id,"receive")===false)return undefined;
 const best=estimateReceiverPass(t,id,options,cache);
 if(!best||t.match.turns[t.match.activeSide]!==8)return best;
 // Last-turn pass proposals prefer the first pitch square in row-major
 // order among equally scored release squares (not minimum movement cost).
 const firstSquare=(a:ReceiverPassEstimate)=>{
  const q=a.action.path.at(-1)?.destination??pair.carrier.position!;
  return q.y*t.match.width+q.x;
 };
 let chosen=best;
 for(const a of receiverPassApproaches(t,id,options,cache,false))
  if(Math.abs(a.probability-best.probability)<=1e-12&&firstSquare(a)<firstSquare(chosen))chosen=a;
 return chosen;
}
/** Direct-reception estimate only. A later stage adds relayed alternatives. */
export function estimateDirectReceiverCatch(t:TurnState,id:string,options:ReceiverPassOptions={},cache=new ReachCache()):number{
 const receiver=t.match.players.find(p=>p.id===id);
 if(!receiver?.position||receiver.posture!=="standing"||has(receiver,"NoHands"))return 0;
 return Math.max(estimateReceiverPass(t,id,options,cache)?.probability??0,estimateReceiverHandoff(t,id,options,cache));
}
