import type {Player,MatchState} from "./state.js";
import type {TurnState} from "./activation.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges} from "./reach.js";
import type {MacroAction} from "./lugl-actions.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
const skill=(p:Player,name:string)=>p.skills.some(s=>s.replace(/ /g,"").toLowerCase()===name.toLowerCase());
const preferable=["Block","Dodge","Guard","FoulAppearance","MultipleBlock","MightyBlow","ThickSkull","Claws","Stab","Juggernaut","PilingOn","Stakes","StandFirm","Wrestle"];
const avoid=["ReallyStupid","BoneHead","TakeRoot","KickOffReturn","Leader","Pass","Bombardier","Accurate","ExtraArms","SafeThrow","SureHands","TwoHeads","NervesOfSteel","Catch","Loner"];
const badMove=["BloodLust","BoneHead","ReallyStupid","TakeRoot"];
/** Native experience is absent from A1, so it is an explicit input when used. */
export type NativeAssistActor=Readonly<{player:Player;experience?:number}>;
function blockerCompare(a:NativeAssistActor,b:NativeAssistActor):number{
 const p=a.player,q=b.player;
 let r=Number(skill(p,"Chainsaw"))-Number(skill(q,"Chainsaw")) || p.st-q.st;
 for(const name of preferable)r ||= Number(skill(p,name))-Number(skill(q,name));
 for(const name of avoid)r ||= Number(skill(q,name))-Number(skill(p,name));
 return r||Number(skill(p,"Pro"))-Number(skill(q,"Pro"))||(a.experience??0)-(b.experience??0);
}
export function compareNativeAssistActors(a:NativeAssistActor,b:NativeAssistActor,bestBlitzer?:string):number{
 const p=a.player,q=b.player;
 return Number(q.posture!=="standing")-Number(p.posture!=="standing")||
 Number(!!q.distracted)-Number(!!p.distracted)||
 Number(badMove.some(name=>skill(p,name)))-Number(badMove.some(name=>skill(q,name)))||
 Number(p.id===bestBlitzer)-Number(q.id===bestBlitzer)||
 blockerCompare(b,a);
}
export type NativeAssistSquare=Readonly<{index:number;gain:number;guardOnly:boolean}>;
export type NativeAssistAssignment=Readonly<{square:number;playerId:string;gain:number}>;
/** UtilitiesAI.matchAssisterAndSquare 1085–1161: retain native square input
 * order for ties, favour higher gain and non-border positions; construct all
 * eligible pairs before the iterative least-options matching. The algorithm
 * is greedy, NOT maximum matching. Guard requirement and >.95 are strict. */
export function matchNativeAssisters(s:Pick<MatchState,"width"|"height">,squares:readonly NativeAssistSquare[],actors:readonly NativeAssistActor[],probability:(actor:Player,square:number)=>number,bestBlitzer?:string):readonly NativeAssistAssignment[]{
 const border=(i:number)=>i%s.width===0||i%s.width===s.width-1||Math.floor(i/s.width)===0||Math.floor(i/s.width)===s.height-1;
 const ordered=[...squares].sort((a,b)=>b.gain-a.gain||Number(border(a.index))-Number(border(b.index)));
 const roster=[...actors].sort((a,b)=>compareNativeAssistActors(a,b,bestBlitzer)).map(a=>a.player);
 const waiting=new Map(ordered.map(q=>[q.index,roster.filter(p=>probability(p,q.index)>.95&&(!q.guardOnly||skill(p,"Guard")))]));
 if(waiting.size!==ordered.length)throw new Error("duplicate native support square");
 const selection=new Map<number,Player>();
 for(let threshold=1;waiting.size;){
  const chosen=new Set<string>(),removed:number[]=[];
  for(const [square,eligible] of waiting){
   const remaining=eligible.filter(p=>!chosen.has(p.id));
   waiting.set(square,remaining);
   if(!remaining.length)removed.push(square);
   else if(remaining.length<=threshold){const p=remaining[0]!;chosen.add(p.id);selection.set(square,p);removed.push(square);}
  }
  for(const key of removed)waiting.delete(key);
  // Native removes actors selected earlier in THIS pass from subsequent
  // entries, not from already visited entries. Retain that ordering and
  // replan after the first real preparation, never execute a batch blindly.
  if(!removed.length)threshold++;
 }
 return ordered.flatMap(q=>{const p=selection.get(q.index);return p?[{square:q.index,playerId:p.id,gain:q.gain}]:[]});
}
export function nativeAssistGain(positions:readonly NativeAssistAssignment[]):number{return positions.reduce((sum,p)=>sum+p.gain,0);}
/** Board adapter: reuse one R2 native Reach map per actor. The square list
 * itself comes from the particular Drefsante improvement branch (not a
 * generic adjacent-square heuristic). */
export function prepareNativeAssisters(t:TurnState,attackerId:string,squares:readonly NativeAssistSquare[],exclusions:DrefsanteDecisionExclusions,options:{bestBlitzer?:string;blizzard?:boolean;experience?:ReadonlyMap<string,number>;excludeCarrier?:boolean;eligiblePlayerIds?:ReadonlySet<string>}={},cache=new ReachCache()):readonly (NativeAssistAssignment&{action:MacroAction})[]{
 const s=t.match;
 // The public native overload supplies getPlayersAvailableToAssistSafely,
 // rather than every unused teammate. Marked standing players are not free
 // to prepare another support; the safely-rising prone case remains eligible.
 const enemyZones=(p:Player)=>s.players.filter(o=>o.side!==p.side&&o.position&&o.posture==="standing"&&Math.max(Math.abs(o.position.x-p.position!.x),Math.abs(o.position.y-p.position!.y))===1).length;
 const actorList=s.players.filter(p=>p.side===s.activeSide&&p.position!==null&&!p.used&&p.posture!=="stunned"&&p.id!==attackerId&&(!options.eligiblePlayerIds||options.eligiblePlayerIds.has(p.id))&&exclusions.allows(p.id,"move")&&(!options.excludeCarrier||s.ball.kind!=="carried"||s.ball.playerId!==p.id)&&(enemyZones(p)===0||p.posture==="prone"&&enemyZones(p)<=1));
 const snapshots=new Map(actorList.map(p=>[p.id,p.posture==="prone"?{...s,players:s.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}:s]));
 const path=(p:Player,square:number)=>cache.drefsante(snapshots.get(p.id)!,p.id,{...(options.blizzard===undefined?{}:{blizzard:options.blizzard}),spent:p.posture==="prone"&&!skill(p,"JumpUp")?3:0}).bestPaths.get(square);
 const assignments=matchNativeAssisters(s,squares,actorList.map(player=>{const experience=options.experience?.get(player.id);return experience===undefined?{player}:{player,experience};}),(p,q)=>path(p,q)?.probability??0,options.bestBlitzer);
 return assignments.map(a=>{
  const p=actorList.find(p=>p.id===a.playerId)!,node=path(p,a.square);
  if(!node)throw new Error("native support path missing");
  return {...a,action:{kind:"move",playerId:p.id,path:reconstructReachEdges(node)}};
 });
}
