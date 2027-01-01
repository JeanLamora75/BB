import type {TurnState} from "./activation.js";
import {distance} from "./move-checks.js";
import {drefsanteCanBlockTargets,selectDrefsanteBlitzPath} from "./drefsante-action-availability.js";
import {luglNativeRush} from "./lugl-native-probability.js";
import {ReachCache} from "./reach-cache.js";
import {reconstructReachEdges,type ReachNode} from "./reach.js";
import {onPitch,type MatchState,type Player,type Position} from "./state.js";

/** BB2016 macro actions; the path omits the starting square. Projection and
 * execution (including pass/stand-up rules) are separate concerns. */
export type MacroPath=ReadonlyArray<Readonly<{destination:Position;kind:"move"|"leap";movementCost:number}>>;
export type MacroAction=
 | Readonly<{kind:"endTurn"}>
 | Readonly<{kind:"move";playerId:string;path:MacroPath}>
 | Readonly<{kind:"block"|"jumpUpBlock";playerId:string;targetId:string;strike?:"stab";nativeDefensePush?:true}>
 | Readonly<{kind:"blitz"|"pass"|"handoff";playerId:string;targetId:string;path:MacroPath;strike?:"stab";nativeDefensePush?:true}>
 | Readonly<{kind:"foul";playerId:string;targetId:string;path:MacroPath}>
 | Readonly<{kind:"throwBomb";playerId:string;target:Position}>
 | Readonly<{kind:"throwPlayer";playerId:string;ammoId:string;target:Position;path:MacroPath}>;
export type MacroCandidate=Readonly<{action:MacroAction;pMove:number;pathSource?:"drefsante-short"}>;
type Reach=ReturnType<ReachCache["lugl"]>;
const f=Math.fround;
const dirs=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]] as const;
const idx=(s:MatchState,p:Position)=>p.y*s.width+p.x;
const adj=(s:MatchState,p:Position)=>dirs.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})).filter(q=>onPitch(s,q));
const standing=(p:Player)=>p.position!==null&&p.posture==="standing";
const activatable=(s:MatchState,p:Player)=>p.side===s.activeSide&&!p.used&&p.position!==null&&p.posture!=="stunned";
const progress=(s:MatchState,p:Player,q:Position)=>p.side===0?q.x:s.width-1-q.x;
const inGoal=(s:MatchState,p:Player,q:Position)=>progress(s,p,q)===s.width-1;
function carrier(s:MatchState){const b=s.ball;return b.kind==="carried"?s.players.find(p=>p.id===b.playerId):undefined;}
const ballPosition=(s:MatchState)=>s.ball.kind==="loose"?s.ball.position:carrier(s)?.position;
const at=(s:MatchState,q:Position)=>s.players.find(p=>p.position&&distance(p.position,q)===0);
function zones(s:MatchState,p:Player,q:Position,exclude?:string){
 return s.players.filter(o=>o.side!==p.side&&o.id!==exclude&&standing(o)&&!o.distracted&&distance(o.position!,q)===1).length;
}
function friends(s:MatchState,p:Player,q:Position){
 return s.players.filter(o=>o.id!==p.id&&o.side===p.side&&standing(o)&&distance(o.position!,q)===1).length;
}
function ordered(reach:Reach){return [...reach.destinations].sort(([a],[b])=>a-b).map(([,node])=>node);}

/** actions.rs select_moves, commit f5c107d: row-major traversal, last maximum
 * for Rust max_by, stable first ties for sorted adjacent support. */
export function selectLuglMoveNodes(s:MatchState,p:Player,r:Reach):readonly ReachNode[]{
 const reach=ordered(r).filter(n=>n.probability>f(.05));
 if(!reach.length)return [];
 const picks:ReachNode[]=[];
 const push=(n:ReachNode|undefined)=>{if(n&&!picks.some(x=>distance(x.position,n.position)===0))picks.push(n);};
 const best=(min:number,key:(n:ReachNode)=>number,valid?:(n:ReachNode)=>boolean)=>{
  let chosen:ReachNode|undefined,score=-Infinity;
  for(const n of reach)if(n.probability>=f(min)){
   const value=key(n);
   if(value>=score){chosen=n;score=value;}
  }
  if(chosen&&(!valid||valid(chosen)))push(chosen);
 };
 const prog=(n:ReachNode)=>progress(s,p,n.position);
 const own=carrier(s),ball=ballPosition(s);
 if(s.ball.kind==="loose")push(r.destinations.get(idx(s,s.ball.position)));
 if(own?.id===p.id){
  best(.05,n=>inGoal(s,p,n.position)?n.probability:-1,n=>inGoal(s,p,n.position));
  best(.99,prog);best(.7,prog);
  best(.9,n=>f(f(prog(n)+f(2*friends(s,p,n.position)))-f(3*zones(s,p,n.position))));
  best(.99,n=>f(f(f(-10*zones(s,p,n.position))+f(3*friends(s,p,n.position)))-f(prog(n)*f(.1))));
 }else{
  best(.99,prog);best(.75,prog);
  if(own?.position){
   const cp=own.position;
   const near=reach.filter(n=>distance(n.position,cp)===1);
   if(own.side===p.side){
    const value=(n:ReachNode)=>f(n.probability+f(f(.02)*prog(n)));
    near.sort((a,b)=>value(b)-value(a));
    near.slice(0,2).forEach(push);
    const valid=(n:ReachNode)=>[2,3].includes(distance(n.position,cp))&&prog(n)>progress(s,p,cp);
    best(.8,n=>valid(n)?f(n.probability+f(f(.05)*prog(n))):-1,valid);
   }else{
    near.sort((a,b)=>b.probability-a.probability);
    near.slice(0,2).forEach(push);
    const valid=(n:ReachNode)=>distance(n.position,cp)>=1&&distance(n.position,cp)<=3&&prog(n)<progress(s,p,cp);
    best(.8,n=>valid(n)?f(n.probability-f(f(.1)*distance(n.position,cp))):-9,valid);
   }
  }else if(ball){
   const near=reach.filter(n=>distance(n.position,ball)===1).sort((a,b)=>b.probability-a.probability);
   push(near[0]);
  }
  if(ball)best(.9,n=>f(-distance(n.position,ball)+n.probability));
  best(.99,n=>f(-prog(n)-f(f(.3)*Math.abs(n.position.y-Math.floor(s.height/2)))));
 }
 return picks;
}

// bb16.rs PASS_MATRIX: native ruler, not Euclidean approximations.
const passMatrix=[
 [0,1,1,1,2,2,2,3,3,3,3,4,4,4],
 [1,1,1,1,2,2,2,3,3,3,3,4,4,4],
 [1,1,1,2,2,2,2,3,3,3,3,4,4,5],
 [1,1,2,2,2,2,2,3,3,3,4,4,4,5],
 [2,2,2,2,2,2,3,3,3,3,4,4,4,5],
 [2,2,2,2,2,3,3,3,3,4,4,4,5,5],
 [2,2,2,2,3,3,3,3,3,4,4,4,5,5],
 [3,3,3,3,3,3,3,3,4,4,4,5,5,5],
 [3,3,3,3,3,3,3,4,4,4,4,5,5,5],
 [3,3,3,3,3,4,4,4,4,4,5,5,5,5],
 [3,3,3,4,4,4,4,4,4,5,5,5,5,5],
 [4,4,4,4,4,4,4,5,5,5,5,5,5,5],
 [4,4,4,4,4,5,5,5,5,5,5,5,5,5],
 [4,4,5,5,5,5,5,5,5,5,5,5,5,5]
] as const;
export function luglPassBand(from:Position,to:Position):number|undefined{
 const band=passMatrix[Math.abs(from.y-to.y)]?.[Math.abs(from.x-to.x)];
 return band===undefined||band===5?undefined:Math.max(0,band-1);
}
export function luglCanPass(from:Position,to:Position,blizzard=false):boolean{
 const band=luglPassBand(from,to);
 return band!==undefined&&(!blizzard||band<=1);
}
/** pass_origin: >= .60, lexicographic band, tackle zones, truncated f32
 * probability *1000; strict improvement keeps the first row-major tie. */
export function selectLuglPassOrigin(s:MatchState,p:Player,r:Reach,target:Position,blizzard=false){
 let best:ReachNode|undefined,key:readonly number[]|undefined;
 for(const n of ordered(r)){
  if(n.probability<f(.6)||!luglCanPass(n.position,target,blizzard)||at(s,n.position))continue;
  const k=[luglPassBand(n.position,target)!,zones(s,p,n.position),-Math.trunc(f(n.probability*1000))];
  if(!key||k[0]!<key[0]!||(k[0]===key[0]&&(k[1]!<key[1]!||(k[1]===key[1]&&k[2]!<key[2]!)))){
   key=k;best=n;
  }
 }
 return best;
}

/** game.rs block_dice on the unchanged board with hypothetical attack square.
 * The native calculation also accepts a prone blitzer (standing up is part
 * of its activation). Separate from physical A1 block validation. */
export function luglSignedBlockDice(s:MatchState,att:Player,to:Position,def:Player):number{
 if(!def.position||att.side===def.side||distance(to,def.position)!==1)throw new Error("invalid block approach");
 const assists=(side:Player,near:Position,exclude:Player)=>s.players.filter(h=>
  h.id!==att.id&&h.id!==def.id&&h.side===side.side&&standing(h)&&distance(h.position!,near)===1&&
  (h.skills.includes("Guard")||zones(s,h,h.position!,exclude.id)===0)).length;
 const a=att.st+assists(att,def.position,def),d=def.st+assists(def,to,att);
 const count=a===d?1:Math.max(a,d)>2*Math.min(a,d)?3:2;
 return a>=d?count:-count;
}
function candidate(action:MacroAction,pMove=1):MacroCandidate{return {action,pMove};}
function path(n:ReachNode){return reconstructReachEdges(n);}
function block(p:Player,o:Player){return candidate({kind:"block",playerId:p.id,targetId:o.id});}
/** Local standing blocks without consulting Reach. */
export function luglLocalBlocks(s:MatchState,p:Player):readonly MacroCandidate[]{
 if(!activatable(s,p)||!standing(p))return [];
 const result:MacroCandidate[]=[];
 for(const q of adj(s,p.position!)){
  const o=at(s,q);if(o&&o.side!==p.side&&standing(o))result.push(block(p,o));
 }
 return result;
}
export type GenerationOptions={mode?:"reduced"|"all";blizzard?:boolean;gameOver?:boolean};
type Availability=(playerId:string,role:"move"|"block"|"receive")=>boolean;
type HybridPolicy=Readonly<{allows:Availability;shortBlitzAlternatives:boolean}>;
/** legal_actions / all_actions at f5c107d. "all" is native all_actions,
 * not every possible legal path: pass origins are still reduced. */
export function generateLuglCandidates(t:TurnState,options:GenerationOptions={},cache=new ReachCache()):readonly MacroCandidate[]{
 return generateCandidates(t,options,cache);
}
/** V4 composition of already selected decision reservations with native LUGL
 * reduction. A feasible Drefsante variant is considered only when the LUGL
 * paths reach an approach square, but none leaves movement for the hit.
 * Native oracle mode above never invokes this composition. */
export function generateHybridCandidates(t:TurnState,policy:HybridPolicy,options:GenerationOptions={},cache=new ReachCache()):readonly MacroCandidate[]{
 return generateCandidates(t,options,cache,policy);
}
function generateCandidates(t:TurnState,options:GenerationOptions,cache:ReachCache,policy?:HybridPolicy):readonly MacroCandidate[]{
 if(t.activation)throw new Error("macro generation requires an activation boundary");
 const s=t.match,all=options.mode==="all",out:MacroCandidate[]=[candidate({kind:"endTurn"})];
 if(options.gameOver)return out;
 const held=carrier(s);
 const blitzes:{target:number;score:number;candidate:MacroCandidate}[]=[];
 for(const p of s.players){
  if(!activatable(s,p))continue;
  const here=p.position!;
  const mayMove=policy?.allows(p.id,"move")??true;
  // Drefsante UtilitiesAI excludes BallAndChain from normal local blocks
  // and normal blitzes; dedicated movement/skill handling remains A8.
  const mayBlock=(policy?.allows(p.id,"block")??true)&&(!policy||!p.skills.includes("Ball and Chain"));
  // Block exceptions also admit ordinary blitzes (native blockOrBlitzAction).
  // Delay Reach if only a local block is allowed and blitz is spent.
  const r=mayMove||(mayBlock&&t.resources.blitz)?cache.lugl(s,p.id):undefined;
  if(r&&mayMove){
   const reach=all?ordered(r).filter(n=>n.probability>0):selectLuglMoveNodes(s,p,r);
   for(const n of reach)out.push(candidate({kind:"move",playerId:p.id,path:path(n)},n.probability));
  }
  if(!all&&mayBlock)out.push(...luglLocalBlocks(s,p));
  if(policy&&mayBlock&&p.posture==="prone"&&p.skills.includes("Jump Up")){
   for(const o of drefsanteCanBlockTargets(t,p,{phase:"play"}))
    // Separate kind: an ordinary block resolver must never execute it
    // without the native Jump Up check/rise transition (A4/A8).
    out.push(candidate({kind:"jumpUpBlock",playerId:p.id,targetId:o.id}));
  }
  const budget=Math.max(0,p.ma-(p.posture==="prone"?3:0)),limit=Math.min(12,budget+(p.skills.includes("Sprint")?3:2));
  for(const [target,o] of s.players.entries()){
   if(!standing(o)||o.id===p.id)continue;
   const there=o.position!,dist=distance(here,there);
   if(o.side!==p.side){
    if(all&&mayBlock&&standing(p)&&dist===1)out.push(block(p,o));
    if(!r||!mayBlock||!t.resources.blitz||dist<=1||dist>limit+1)continue;
    let best:ReachNode|undefined,bestP=0,nativeFeasible=false;
    const tooLong:Position[]=[];
    for(const q of adj(s,there)){
     const n=r.destinations.get(idx(s,q));
     if(!n||n.probability<=0)continue;
     if(n.steps+1>limit){tooLong.push(q);continue;}
     nativeFeasible=true;
     if(all){out.push(candidate({kind:"blitz",playerId:p.id,targetId:o.id,path:path(n)},n.probability));continue;}
     const probability=n.steps+1>budget?f(n.probability*luglNativeRush(p.skills.includes("Sure Feet"))):n.probability;
     if(!best||probability>bestP){best=n;bestP=probability;}
    }
    let alternative=false;
    if(!nativeFeasible&&policy?.shortBlitzAlternatives&&tooLong.length&&standing(p)){
     const variants=cache.drefsante(s,p.id,{blizzard:options.blizzard??false});
     for(const q of tooLong){
      if(s.ball.kind==="loose"&&distance(s.ball.position,q)===0)continue;
      const key=idx(s,q);
      const n=selectDrefsanteBlitzPath(variants.bestPaths.get(key),variants.alternatives.get(key)??[],limit);
      if(!n||n.steps<1||n.steps+1>limit||n.probability<=0)continue;
      const probability=n.steps+1>budget?f(f(n.probability)*luglNativeRush(p.skills.includes("Sure Feet"))):f(n.probability);
      const c={...candidate({kind:"blitz",playerId:p.id,targetId:o.id,path:path(n)},probability),pathSource:"drefsante-short" as const};
      if(all){out.push(c);continue;}
      if(!best||probability>bestP){best=n;bestP=probability;alternative=true;}
     }
    }
    if(best){
     const dice=luglSignedBlockDice(s,p,best.position,o);
     blitzes.push({target,score:f(f(bestP*f(2+dice))+(held?.id===o.id?3:0)),
      candidate:{...candidate({kind:"blitz",playerId:p.id,targetId:o.id,path:path(best)},bestP),...(alternative?{pathSource:"drefsante-short" as const}:{})}});
    }
   }else if(r&&mayMove&&held?.id===p.id&&(policy?.allows(o.id,"receive")??true)){
    if(t.resources.pass){
     if(standing(p)&&luglCanPass(here,there,options.blizzard))out.push(candidate({kind:"pass",playerId:p.id,targetId:o.id,path:[]}));
     const n=selectLuglPassOrigin(s,p,r,there,options.blizzard);
     if(n)out.push(candidate({kind:"pass",playerId:p.id,targetId:o.id,path:path(n)},n.probability));
    }
    if(t.resources.handoff){
     const direct=standing(p)&&dist===1;
     if(direct)out.push(candidate({kind:"handoff",playerId:p.id,targetId:o.id,path:[]}));
     if(all||!direct){
      let best:ReachNode|undefined;
      for(const q of adj(s,there)){
       const n=r.destinations.get(idx(s,q));
       if(!n||n.probability<=(all?0:f(.05)))continue;
       if(all){out.push(candidate({kind:"handoff",playerId:p.id,targetId:o.id,path:path(n)},n.probability));continue;}
       if(!best||n.probability>best.probability)best=n;
      }
      if(best)out.push(candidate({kind:"handoff",playerId:p.id,targetId:o.id,path:path(best)},best.probability));
     }
    }
   }
  }
 }
 if(!all){
  blitzes.sort((a,b)=>a.target-b.target||b.score-a.score);
  let target=-1,count=0;
  for(const b of blitzes){
   if(b.target!==target){target=b.target;count=0;}
   if(count<2){out.push(b.candidate);count++;}
  }
 }
 return out;
}
