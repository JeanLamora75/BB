import {hasNativeTackleZone,nativeBlockAssisters,nativeBlockStrengthValues,nativeSignedDice} from "./drefsante-block-metrics.js";
import {nativeHashSetOrder} from "./drefsante-hash-order.js";
import {distance} from "./move-checks.js";
import {onPitch,type MatchState,type Position,type Player} from "./state.js";
import type {NativeAssistSquare} from "./drefsante-assist-matching.js";
const skill=(p:Player,name:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===name.toLowerCase());
/** D12: native assistance geometry, before any available-actor or path matching.
 * A mark on two existing non-Guard assistants has gain two. Candidate-map
 * capacity uses native theoretical counts, including repeated free entries. */
export function nativeBlockImprovementMap(s:MatchState,a:Player,b:Player,from:Position,blitz:boolean,guard:boolean):ReadonlyMap<number,number>{
 const idx=(p:Position)=>p.y*s.width+p.x;
 const stateBall=s.ball,ball=stateBall.kind==="loose"?stateBall.position:stateBall.kind==="carried"?s.players.find(p=>p.id===stateBall.playerId)?.position:undefined;
 const occupied=new Set(s.players.flatMap(p=>p.position?[idx(p.position)]:[]));
 const empty=(p:Position)=>{const out:Position[]=[];for(let y=p.y-1;y<=p.y+1;y++)for(let x=p.x-1;x<=p.x+1;x++){const q={x,y};if(distance(p,q)===1&&onPitch(s,q)&&!occupied.has(idx(q))&&idx(q)!==idx(from)&&(!ball||idx(q)!==idx(ball)))out.push(q);}return out;};
 const {attacker,defender}=nativeBlockStrengthValues(s,a,b,from,blitz);
 const dice=nativeSignedDice(attacker,defender);
 let needed=0;
 if(dice!==3)while(nativeSignedDice(attacker+needed,defender)===dice)needed++;
 const defenders=nativeBlockAssisters(s,b,a,from).filter(p=>!skill(p,"Guard"));
 const marks=new Map<number,number>();
 let theoretical=0;
 for(const d of defenders){
  const neighbours=empty(d.position!);if(neighbours.length)theoretical++;
  for(const q of neighbours){const i=idx(q);marks.set(i,(marks.get(i)??0)+1);}
 }
 const enemyZones=(q:Position)=>s.players.filter(o=>o.side!==a.side&&hasNativeTackleZone(o)&&distance(o.position!,q)===1).length;
 const free:Position[]=[];
 for(const q of empty(b.position!)){
  if(guard||enemyZones(q)-(hasNativeTackleZone(b)?1:0)<=0)free.push(q);
  else for(const d of defenders)if(distance(q,d.position!)===1)free.push(q);
 }
 // Native safely rising existing assistants are candidates at their own square.
 for(const p of s.players)if(p.id!==a.id&&p.side===a.side&&p.position&&p.posture==="prone"&&!p.used&&distance(p.position,b.position!)===1&&(skill(p,"Guard")||enemyZones(p.position)<=1))free.push(p.position);
 if(theoretical+free.length<needed)return new Map();
 for(const q of free)if(!marks.has(idx(q)))marks.set(idx(q),1);
 return new Map(nativeHashSetOrder([...marks],e=>e[0]));
}
/** Native preparatory branch uses the Guard-expanded map for matching and
 * the ordinary map to determine Guard-only locations. No path is executed. */
export function nativeBlockImprovementSquares(s:MatchState,a:Player,b:Player,from:Position,blitz:boolean):readonly NativeAssistSquare[]{
 const ordinary=nativeBlockImprovementMap(s,a,b,from,blitz,false),expanded=nativeBlockImprovementMap(s,a,b,from,blitz,true);
 return [...expanded].map(([index,gain])=>({index,gain,guardOnly:!ordinary.has(index)}));
}
