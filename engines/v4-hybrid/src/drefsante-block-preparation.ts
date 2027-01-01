import type {TurnState} from "./activation.js";
import type {Player,Position,MatchState} from "./state.js";
import {distance} from "./move-checks.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {nativeBlockStrengthValues,nativeSignedDice,hasNativeTackleZone} from "./drefsante-block-metrics.js";
import {nativeBlockImprovementMap} from "./drefsante-assist-geometry.js";
import {nativeAssistGain,prepareNativeAssisters} from "./drefsante-assist-matching.js";
import {reconstructReachEdges} from "./reach.js";
import {ReachCache} from "./reach-cache.js";
import type {MacroAction} from "./lugl-actions.js";
const skill=(p:Player,name:string)=>p.skills.some(x=>x.replace(/ /g,"").toLowerCase()===name.toLowerCase());
/** Lrb6Rules.getNumberOfNeededModifierToGainBlockDices for normal strikes,
 * without Dauntless success or Multiple Block. The .88 discontinuity is
 * native, distinct from the .95 path gate. */
export function neededNativeSupportGain(A:number,B:number,minSurvival:number):number{
 const start=minSurvival<.88?nativeSignedDice(A,B):1;
 if(start===3)return 999;
 let gain=1;
 while(nativeSignedDice(A+gain,B)<=start)gain++;
 return gain;
}
function unsafeBorder(s:MatchState,p:Player,i:number):boolean{
 if(skill(p,"StandFirm")||skill(p,"SideStep"))return false;
 const x=i%s.width,y=Math.floor(i/s.width);
 const teammate=(x:number,y:number)=>s.players.some(q=>q.id!==p.id&&q.side===p.side&&q.position?.x===x&&q.position.y===y);
 return (x===0&&!teammate(1,y))||(x===s.width-1&&!teammate(s.width-2,y))||(y===0&&!teammate(x,1))||(y===s.height-1&&!teammate(x,s.height-2));
}
/** D12 moveFreePlayerToImproveBlock: ordinary strike branch. Re-plan after
 * executing the first preparation, not the entire theoretical matching. */
export function chooseNativeBlockPreparation(t:TurnState,a:Player,b:Player,from:Position,blitz:boolean,minSurvival:number,exclusions:DrefsanteDecisionExclusions,options:Readonly<{blitzPath?:ReadonlySet<number>;bestBlitzer?:string;blizzard?:boolean;experience?:ReadonlyMap<string,number>}>= {},cache=new ReachCache()):MacroAction|undefined{
 const s=t.match,{attacker,defender}=nativeBlockStrengthValues(s,a,b,from,blitz),dice=nativeSignedDice(attacker,defender);
 if(dice===3||(dice===2&&b.st>=4))return undefined;
 const stateBall=s.ball,ball=stateBall.kind==="loose"?stateBall.position:stateBall.kind==="carried"?s.players.find(p=>p.id===stateBall.playerId)?.position:undefined;
 const nextBall=(p:Position)=>!!ball&&distance(p,ball)===1;
 const enemyZones=(p:Position)=>s.players.filter(o=>o.side!==a.side&&hasNativeTackleZone(o)&&distance(o.position!,p)===1).length;
 const eligible=new Set(s.players.filter(p=>{
  if(p.side!==a.side||!p.position||p.id===a.id||p.used||p.posture==="stunned"||skill(p,"BloodLust")||(stateBall.kind==="carried"&&stateBall.playerId===p.id))return false;
  if(!exclusions.allows(p.id,"move")&&!(nextBall(b.position!)&&nextBall(p.position)))return false;
  const z=enemyZones(p.position);
  return z===0||(p.posture==="prone"&&distance(p.position,b.position!)===1&&(skill(p,"Guard")||z<=1));
 }).map(p=>p.id));
 if(!eligible.size)return undefined;
 const normal=nativeBlockImprovementMap(s,a,b,from,blitz,false),expanded=nativeBlockImprovementMap(s,a,b,from,blitz,true);
 // Native computes Guard-only keys before removing blitz-path squares
 // from its ordinary map, then matches using the expanded map.
 if(![...normal.keys()].some(q=>!blitz||!options.blitzPath?.has(q)))return undefined;
 const squares=[...expanded].map(([index,gain])=>({index,gain,guardOnly:!normal.has(index)}));
 const prep=prepareNativeAssisters(t,a.id,squares,new DrefsanteDecisionExclusions(),{...options,eligiblePlayerIds:eligible,excludeCarrier:true},cache);
 if(nativeAssistGain(prep)<neededNativeSupportGain(attacker,defender,minSurvival))return undefined;
 for(const p of prep){
  const actor=s.players.find(q=>q.id===p.playerId)!;
  if(!unsafeBorder(s,actor,p.square))return p.action;
 }
 return undefined;
}

/** Native Really Stupid preparation: first safe helper route in roster
 * and neighbour order. Further native predicate cases require qualification. */
export function chooseNativeReallyStupidPreparation(t:TurnState,a:Player,exclusions:DrefsanteDecisionExclusions,options:Readonly<{blitzPath?:ReadonlySet<number>;blizzard?:boolean}>={},cache=new ReachCache()):MacroAction|undefined{
 const s=t.match;
 if(!a.position||!skill(a,"ReallyStupid"))return undefined;
 const origin=a.position;
 if(s.players.some(p=>p.id!==a.id&&p.side===a.side&&p.position&&p.posture==="standing"&&!skill(p,"ReallyStupid")&&distance(p.position,origin)===1))return undefined;
 for(const p of s.players){
  if(p.id===a.id||p.side!==a.side||!p.position||p.used||p.posture==="stunned"||skill(p,"ReallyStupid")||!exclusions.allows(p.id,"move"))continue;
  const snapshot:MatchState=p.posture==="prone"?{...s,players:s.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}:s;
  const reach=cache.drefsante(snapshot,p.id,{spent:p.posture==="prone"&&!skill(p,"JumpUp")?3:0,blizzard:options.blizzard});
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const x=origin.x+dx,y=origin.y+dy,i=y*s.width+x;
   if(!(dx||dy)||x<0||y<0||x>=s.width||y>=s.height||options.blitzPath?.has(i)||unsafeBorder(s,p,i))continue;
   if(s.players.some(q=>q.position?.x===x&&q.position.y===y))continue;
   const node=reach.bestPaths.get(i);
   if(node&&node.probability===1)return {kind:"move",playerId:p.id,path:reconstructReachEdges(node)};
  }
 }
 return undefined;
}

/** Stationary native Thrall preparation; moving strike destinations and
 * native multi-helper ordering require separate differential qualification. */
export function chooseNativeThrallPreparation(t:TurnState,a:Player,exclusions:DrefsanteDecisionExclusions,options:Readonly<{blizzard?:boolean;destination?:Position;previous?:Position}>={},cache=new ReachCache()):MacroAction|undefined{
 const s=t.match;
 if(!a.position||a.used||t.activation||!skill(a,"BloodLust")||a.rosterTeam?.toLowerCase()!=="vampire"||s.ball.kind!=="carried"||s.ball.playerId!==a.id)return undefined;
 const origin=options.destination??a.position;
 const thrall=(p:Player)=>p.side===a.side&&p.rosterType?.toLowerCase()==="thrall"&&p.position!==null;
 if(s.players.some(p=>thrall(p)&&distance(p.position!,origin)===1))return undefined;
 for(const p of s.players){
  if(!thrall(p)||p.used||p.posture==="stunned"||!exclusions.allows(p.id,"move"))continue;
  const snapshot:MatchState=p.posture==="prone"?{...s,players:s.players.map(q=>q.id===p.id?{...q,posture:"standing" as const}:q)}:s;
  const reach=cache.drefsante(snapshot,p.id,{spent:p.posture==="prone"&&!skill(p,"JumpUp")?3:0,blizzard:options.blizzard});
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const x=origin.x+dx,y=origin.y+dy,i=y*s.width+x;
   if(!(dx||dy)||x<0||y<0||x>=s.width||y>=s.height||(options.previous?.x===x&&options.previous.y===y)||unsafeBorder(s,p,i)||s.players.some(q=>q.position?.x===x&&q.position.y===y))continue;
   const node=reach.bestPaths.get(i);
   if(node&&node.probability===1)return {kind:"move",playerId:p.id,path:reconstructReachEdges(node)};
  }
 }
 return undefined;
}
