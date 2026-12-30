import type {TurnState} from "./activation.js";
import type {MatchState,Player,Position} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import type {MacroAction} from "./lugl-actions.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
const skill=(p:Player,name:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===name.toLowerCase());
/** ProbabilitiesTool internal pickup estimate, not the physical LUGL roll.
 * Native Pro estimate is half the first attempt plus half a full retry. */
export function nativePickupEstimate(p:Player,zones:number,rain:boolean,proUsed=false):number{
 if(skill(p,"NoHands"))return 0;
 const mod=1+(skill(p,"ExtraArms")?1:0)-(skill(p,"BigHand")?0:zones+Number(rain));
 const v=Math.max(1,Math.min(5,p.ag+mod))/6;
 if(skill(p,"SureHands"))return v+(1-v)*v;
 if(skill(p,"Pro")&&!proUsed)return .5*v+.5*(v+(1-v)*v);
 return v;
}
/** Native PickerComparator prefers positive result; an identical score keeps
 * the first available actor unless these lexicographic criteria improve it. */
export function compareNativePickers(a:Player,b:Player,ball:Position):number{
 const good=(name:string)=>Number(skill(a,name))-Number(skill(b,name));
 const bad=(name:string)=>-good(name);
 let r=bad("NoHands")||bad("BallAndChain")||a.ag-b.ag;
 for(const name of ["SureHands","BigHand","Pass","SafeThrow","NervesOfSteel"])r ||= good(name);
 for(const name of ["Catch","ReallyStupid","BoneHead","TakeRoot","WildAnimal","Loner"])r ||= bad(name);
 for(const name of ["KickOffReturn","Dodge","Pro","TwoHeads","HailMaryPass"])r ||= good(name);
 return r||a.ma-b.ma||good("Wrestle")||(a.ma-distance(a.position!,ball))-(b.ma-distance(b.position!,ball));
}
export type NativePicker=Readonly<{player:Player;pathProbability:number;pickupEstimate:number;combinedEstimate:number;action:MacroAction}>;
/** D07 getPlayerWithHighestProbabilityToPickUpBall. This reserves an actor;
 * it does not bypass the earlier scoring, cleaning or protection stages. */
export function selectNativePicker(t:TurnState,options:Readonly<{rain?:boolean;blizzard?:boolean;proUsed?:ReadonlySet<string>}>= {},cache=new ReachCache()):NativePicker|undefined{
 const s=t.match,ball=s.ball;
 if(ball.kind!=="loose"||s.players.some(p=>p.position&&distance(p.position,ball.position)===0))return undefined;
 const zones=s.players.filter(p=>p.side!==s.activeSide&&hasNativeTackleZone(p)&&distance(p.position!,ball.position)===1).length;
 let best:NativePicker|undefined;
 for(const p of s.players){
  if(p.side!==s.activeSide||!p.position||p.used||p.posture==="stunned"||skill(p,"BallAndChain"))continue;
  const spent=p.posture==="prone"&&!skill(p,"JumpUp")?3:0;
  if(spent>p.ma+(skill(p,"Sprint")?3:2))continue;
  const snapshot:MatchState=p.posture==="prone"?{...s,players:s.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}:s;
  const path=cache.drefsante(snapshot,p.id,{spent,blizzard:options.blizzard,proUsed:options.proUsed?.has(p.id)}).bestPaths.get(ball.position.y*s.width+ball.position.x);
  if(!path)continue;
  const pickupEstimate=nativePickupEstimate(p,zones,!!options.rain,options.proUsed?.has(p.id)),combinedEstimate=pickupEstimate*path.probability;
  if(!best||combinedEstimate>best.combinedEstimate||(combinedEstimate===best.combinedEstimate&&compareNativePickers(p,best.player,ball.position)>0)){
   best={player:p,pathProbability:path.probability,pickupEstimate,combinedEstimate,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(path)}};
  }
 }
 return best;
}
export function reserveNativePicker(t:TurnState,exclusions:DrefsanteDecisionExclusions,options:Parameters<typeof selectNativePicker>[1]={},cache=new ReachCache()):NativePicker|undefined{
 const picker=selectNativePicker(t,options,cache);
 if(picker)exclusions.addException(picker.player,"Will take the ball");
 return picker;
}
