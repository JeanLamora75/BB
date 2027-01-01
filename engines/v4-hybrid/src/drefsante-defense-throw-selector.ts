import type {TurnState} from "./activation.js";
import type {MatchState,Player,Position} from "./state.js";
import {onPitch} from "./state.js";
import {distance} from "./move-checks.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {nativeHashSetOrder} from "./drefsante-hash-order.js";
import {transferHas} from "./receiver-transfer-skills.js";
import {nativeTeammateThrowContext,nativeTeammateThrowActivation,nativeTeammateThrowProbability} from "./drefsante-defense-throw-probability.js";

type Weather={sunny?:boolean;blizzard?:boolean};
export type NativeThrowCandidate=Readonly<{
 thrower:Player;ammo:Player;origin:Position;target:Position;throwPath?:ReachNode;ammoPath?:ReachNode;probability:number;
}>;
export type NativeThrowSelection=Readonly<{kind:"throw"|"prepare";selected:NativeThrowCandidate;alternatives:readonly NativeThrowCandidate[]}>;
const index=(s:MatchState,q:Position)=>q.y*s.width+q.x;
const occupied=(s:MatchState,q:Position)=>s.players.some(p=>p.position&&distance(p.position,q)===0);
function emptyNeighbours(s:MatchState,centre:Position){
 const out:Position[]=[];
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  if(!dx&&!dy)continue;
  const q={x:centre.x+dx,y:centre.y+dy};if(onPitch(s,q)&&!occupied(s,q))out.push(q);
 }
 return nativeHashSetOrder(out,q=>index(s,q));
}
/** Candidate retention is intentionally sequential: native uses the latest
 * retained probability as reference, not a global maximum. */
function retain(best:NativeThrowCandidate[],candidate:NativeThrowCandidate){
 const last=best.at(-1)?.probability??0;
 if(candidate.probability<=.10||candidate.probability<last-.001)return;
 if(candidate.probability>last+.001)best.length=0;
 best.push(candidate);
}
export function selectNativeDefenseThrow(t:TurnState,carrier:Player,safe:boolean,weather:Weather={},cache=new ReachCache()):NativeThrowSelection|undefined{
 const s=t.match,target=carrier.position;
 if(!t.resources.pass||!target||carrier.side===s.activeSide||carrier.posture!=="standing")return;
 if((carrier.side===0?s.width-1-target.x:target.x)>carrier.ma)return;
 const own=s.players.filter(p=>p.side===s.activeSide&&p.position);
 const available=own.filter(p=>!p.used&&p.posture!=="stunned"&&(!t.activation||t.activation.playerId===p.id));
 const throwers=available.filter(p=>transferHas(p,"ThrowTeamMate")&&distance(p.position!,target)!==1&&!(t.activation?.playerId===p.id&&t.activation.blockSpent));
 const ammo=own.filter(p=>p.posture==="standing"&&transferHas(p,"RightStuff")&&distance(p.position!,target)!==1);
 if(!throwers.length||!ammo.length)return;
 const pathMaps=new Map<string,ReadonlyMap<number,ReachNode>>();
 const paths=(p:Player)=>{
  let map=pathMaps.get(p.id);if(map)return map;
  const spent=(t.activation?.playerId===p.id?t.activation.movementSpent:0)+(p.posture==="prone"&&!transferHas(p,"JumpUp")?3:0);
  const snapshot=p.posture==="prone"?{...s,players:s.players.map(x=>x.id===p.id?{...x,posture:"standing" as const}:x)}:s;
  map=cache.drefsante(snapshot,p.id,{spent,blizzard:weather.blizzard,leapUsed:t.activation?.leapUsed}).bestPaths;
  pathMaps.set(p.id,map);return map;
 };
 const move=(p:Player,q:Position)=>{
  const n=paths(p).get(index(s,q));
  return n&&(!safe||n.probability>=1-1e-12)?n:undefined;
 };
 const score=(p:Player,q:Position)=>{
  const c=nativeTeammateThrowContext(s,p,q,target,weather);
  return nativeTeammateThrowProbability(c.band!=="NONE",nativeTeammateThrowActivation(s,p,t.activation?.playerId===p.id),c.modifier,transferHas(p,"AlwaysHungry"));
 };
 const direct:NativeThrowCandidate[]=[];
 for(const a of ammo)for(const p of throwers){
  if(p.id===a.id)continue;
  if(distance(a.position!,p.position!)===1)retain(direct,{thrower:p,ammo:a,origin:p.position!,target,probability:score(p,p.position!)});
  for(const q of emptyNeighbours(s,a.position!)){
   const v=score(p,q);if(v<=0)continue;
   const n=move(p,q);if(!n)continue;
   retain(direct,{thrower:p,ammo:a,origin:q,target,throwPath:n,probability:v*n.probability});
  }
 }
 if(direct.length){
  // Stable shortest approach is a provisional tie policy; native comparator
  // is independently audited and exact tie qualification is separate.
  const sorted=[...direct].sort((a,b)=>(a.throwPath?.steps??0)-(b.throwPath?.steps??0));
  return {kind:"throw",selected:sorted[0]!,alternatives:sorted};
 }
 const prepared:NativeThrowCandidate[]=[];
 const squares:Position[]=[];
 for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){
  const q={x,y};if(throwers.some(p=>nativeTeammateThrowContext(s,p,q,target,weather).band!=="NONE"))squares.push(q);
 }
 for(const q of nativeHashSetOrder(squares,q=>index(s,q)))for(const a of ammo){
  if(!available.some(p=>p.id===a.id)||occupied(s,q))continue;
  const am=move(a,q);if(!am)continue;
  for(const p of throwers){
   if(p.id===a.id)continue;
   if(distance(q,p.position!)===1){
    const v=score(p,p.position!);
    retain(prepared,{thrower:p,ammo:a,origin:p.position!,target,ammoPath:am,probability:v*am.probability});
   }
   for(const to of emptyNeighbours(s,q)){
    const v=score(p,to);if(v<=0)continue;
    const n=move(p,to);if(!n)continue;
    retain(prepared,{thrower:p,ammo:a,origin:to,target,throwPath:n,ammoPath:am,probability:v*n.probability*am.probability});
   }
  }
 }
 return prepared.length?{kind:"prepare",selected:prepared[0]!,alternatives:prepared}:undefined;
}
export function nativeThrowMovement(candidate:NativeThrowCandidate,kind:"throw"|"prepare"){
 const node=kind==="throw"?candidate.throwPath:candidate.ammoPath;
 return node?reconstructReachEdges(node):[];
}
