import type {TurnState} from "./activation.js";
import type {Player,Position} from "./state.js";
import {agilityTarget,probability} from "./dice.js";
import {distance,tackleZones} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import type {MacroPath} from "./lugl-actions.js";

export type ReceiverHandoffOptions=Readonly<{rain?:boolean;blizzard?:boolean}>;
export type ReceiverHandoff=Readonly<{
 action:Readonly<{kind:"handoff";playerId:string;targetId:string;path:MacroPath}>;
 movementProbability:number;
 catchProbability:number;
 probability:number;
}>;
const has=(p:Player,name:string)=>p.skills.some(skill=>skill.replace(/ /g,"").toLowerCase()===name.toLowerCase());

/** Intrinsic successful reception of an accurate handoff. This is a local
 * BB2016 rules estimate, not the probability of retaining possession after
 * a failed catch/bounce, and does not assume a team reroll. */
export function ordinaryHandoffCatch(t:TurnState,receiver:Player,options:ReceiverHandoffOptions={}):number{
 if(!receiver.position||receiver.posture!=="standing"||has(receiver,"NoHands"))return 0;
 const zones=has(receiver,"NervesOfSteel")?0:tackleZones(t.match,receiver.side,receiver.position);
 const p=probability({target:agilityTarget(receiver.ag),modifier:1-zones-Number(options.rain??false)+Number(has(receiver,"ExtraArms"))});
 return has(receiver,"Catch")?1-(1-p)*(1-p):p;
}

/** Find a legal ordinary handoff approach on the unchanged receiver square.
 * Enumerate all reachable adjacent origins, maximizing the intrinsic joint
 * movement/catch estimate, then minimize movement cost. The selected macro
 * remains subject to physical projection; no native Java runtime dependency.
 * Unmodeled activation checks are excluded, not silently treated as certain. */
export function chooseReceiverHandoff(t:TurnState,receiverId:string,options:ReceiverHandoffOptions={},cache=new ReachCache()):ReceiverHandoff|undefined{
 if(t.activation||t.match.ball.kind!=="carried")return undefined;
 const ball=t.match.ball;
 const carrier=t.match.players.find(p=>p.id===ball.playerId),receiver=t.match.players.find(p=>p.id===receiverId);
 if(!carrier?.position||!receiver?.position||carrier.id===receiver.id||carrier.side!==t.match.activeSide||receiver.side!==carrier.side||carrier.used||carrier.posture!=="standing"||carrier.distracted||["BoneHead","ReallyStupid","WildAnimal","TakeRoot","BloodLust","BallAndChain"].some(k=>has(carrier,k)))return undefined;
 const catchProbability=ordinaryHandoffCatch(t,receiver,options);
 if(catchProbability<=0)return undefined;
 const target=receiver.position,goal=(q:Position)=>carrier.side===0?q.x===t.match.width-1:q.x===0;
 let best:ReceiverHandoff|undefined,bestCost=Infinity;
 const consider=(q:Position,path:MacroPath,movementProbability:number,cost:number)=>{
  if(distance(q,target)!==1||movementProbability<=0||path.some(e=>goal(e.destination)))return;
  const joint=movementProbability*catchProbability;
  if(!best||joint>best.probability+1e-12||Math.abs(joint-best.probability)<=1e-12&&cost<bestCost){
   best={action:{kind:"handoff",playerId:carrier.id,targetId:receiver.id,path},movementProbability,catchProbability,probability:joint};
   bestCost=cost;
  }
 };
 consider(carrier.position,[],1,0);
 const routes=cache.drefsante(t.match,carrier.id,{blizzard:options.blizzard??false}).bestPaths;
 for(const node of routes.values())if(distance(node.position,target)===1)
  consider(node.position,reconstructReachEdges(node),node.probability,node.steps);
 return best;
}
