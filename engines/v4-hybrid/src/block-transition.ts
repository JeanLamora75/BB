import {assertState,type MatchState,type Player,type Position} from "./state.js";
import {blockDice,type BlockEffect} from "./block.js";
import {planPush} from "./push.js";
import {nativeDefenseCarrierPush} from "./drefsante-defense-push.js";
import {resolveBounce,resolveThrowIn,projectBallArrival} from "./ball-resolution.js";
import {resolveInjury,projectInjury,twoD6,classifyInjury,type Injury} from "./injury.js";
import {tackleZones} from "./move-checks.js";
import {chooseFollow,type FollowContext} from "./reactions.js";
export type FollowDecision = (context:{before:MatchState;match:MatchState;attacker:Player;defender:Player;destination:Position;effect:BlockEffect;blitz?:boolean})=>boolean;
export function drefsanteFollow(buildContext:(context:Parameters<FollowDecision>[0])=>FollowContext):FollowDecision {
  return context=>chooseFollow(buildContext(context));
}
export function applyBlock(s:MatchState,attackerId:string,defenderId:string,effect:BlockEffect,seed:number,rain=false,follow:FollowDecision=()=>true){
  let match=s,turnover=false;const events:string[]=[];
  const player=(id:string)=>{const p=match.players.find(p=>p.id===id);if(!p)throw new Error("unknown player");return p;};
  const patch=(id:string,changes:Partial<Player>)=>{match=patchBlockPlayer(match,id,changes);};
  const holds=(id:string)=>blockHolds(match,id);
  const looseAt=(p:Position)=>blockLooseAt(match,p);
  function bounce(at:Position,crowd=false){
    const r=(crowd?resolveThrowIn:resolveBounce)(match,at,seed,rain);seed=r.seed;match={...match,ball:r.ball};events.push(...r.events);
  }
  const att=player(attackerId),def=player(defenderId);
  blockDice(match,att,def);
  if(att.side!==match.activeSide)throw new Error("inactive attacker");
  if(effect.push){
    const steps=planPush(match,att.position!,defenderId);
    for(const step of steps){
      if(step.crowd){
        const had=holds(step.playerId),r=twoD6(seed);seed=r.seed;
        const injury=classifyInjury(r.value,false);
        patch(step.playerId,crowdPatch(injury));
        events.push("crowd:"+step.playerId+":"+injury);
        if(had){match={...match,ball:{kind:"offPitch"}};bounce(step.from,true);}
      }else{
        patch(step.playerId,{position:step.to});events.push("push:"+step.playerId);
        if(looseAt(step.to))bounce(step.to);
      }
    }
    if(steps.length&&shouldFollowBlock(s,match,attackerId,defenderId,def.position!,effect,follow)){
      patch(attackerId,{position:def.position});events.push("followUp");
      if(looseAt(def.position!))bounce(def.position!);
    }
  }
  function knockDown(id:string,mightyBlow=false){
    const p=player(id);if(!p.position)return;
    const had=holds(id),r=resolveInjury(p.av,p.skills.includes("Thick Skull"),seed,mightyBlow,p.nigglingInjuries??0);seed=r.seed;
    patch(id,blockInjuryPatch(r.outcome));
    if(p.side===match.activeSide)turnover=true;
    events.push("knockDown:"+id+":"+r.outcome);
    if(had){match={...match,ball:{kind:"loose",position:p.position}};bounce(p.position);}
  }
  if(effect.defenderDown)knockDown(defenderId,att.skills.includes("Mighty Blow"));
  if(effect.attackerDown)knockDown(attackerId);
  assertState(match);return {match,seed,turnover,events};
}
// Default follow preserves existing callers; Drefsante callers must supply real context predicates.

export function followStateFacts(c:Parameters<FollowDecision>[0]){
  const {before,match,attacker,defender,destination,effect}=c;
  const from=attacker.position!;
  const carrier=before.ball.kind==="carried"?before.ball.playerId:null;
  const teammate=(x:number,y:number)=>match.players.some(p=>p.side===attacker.side&&p.position?.x===x&&p.position?.y===y);
  const border=(p:Position)=>!attacker.skills.includes("Stand Firm")&&!attacker.skills.includes("Side Step")&&(p.x===0&&!teammate(1,p.y)||p.x===match.width-1&&!teammate(match.width-2,p.y)||p.y===0&&!teammate(p.x,1)||p.y===match.height-1&&!teammate(p.x,match.height-2));
  const ball=before.ball.kind==="loose"?before.ball.position:before.players.find(p=>p.id===carrier)?.position;
  const nextBall=(p:Position)=>!!ball&&Math.max(Math.abs(p.x-ball.x),Math.abs(p.y-ball.y))===1;
  const originalDefender=before.players.find(p=>p.id===defender.id);
  const defenderNeighbours=before.players.filter(p=>p.id!==defender.id&&p.side===defender.side&&p.position&&originalDefender?.position&&Math.max(Math.abs(p.position.x-originalDefender.position.x),Math.abs(p.position.y-originalDefender.position.y))===1);
  const adjacent=(a:Position,b:Position)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))===1;
  const threats=before.players.filter(p=>p.side!==attacker.side&&p.position&&adjacent(p.position,destination)&&p.posture!=="stunned"&&!(effect.defenderDown&&p.id===defender.id)&&tackleZones(before,p.side,p.position)===0);
  const usefulAssist=before.players.some(enemy=>enemy.id!==defender.id&&enemy.side!==attacker.side&&enemy.position&&enemy.posture==="standing"&&adjacent(enemy.position,from)&&before.players.some(friend=>friend.id!==attacker.id&&friend.side===attacker.side&&!friend.used&&friend.position&&adjacent(friend.position,from)&&adjacent(friend.position,enemy.position!)&&attacker.posture==="standing"&&(attacker.skills.includes("Guard")||!before.players.some(o=>o.side!==attacker.side&&o.id!==enemy.id&&o.position&&adjacent(o.position,from)&&o.posture==="standing"))));
  return {
    preservesUsefulAssist:usefulAssist,
    bloodLustWithoutEligibleNeighbour:!!attacker.bloodLustActive&&!before.players.some(p=>p.side===attacker.side&&p.rosterType==="Thrall"&&p.id!==carrier&&p.position&&adjacent(p.position,from)),
    enemyStrengths:threats.map(p=>p.st),enemyHasBlock:threats.some(p=>p.skills.includes("Block")),enemyHasTackle:threats.some(p=>p.skills.includes("Tackle")),
    otherOpponentPreventsMarking:!!originalDefender?.position&&before.players.some(p=>p.id!==attacker.id&&p.side!==defender.side&&p.position&&adjacent(p.position,originalDefender.position!)&&tackleZones(before,p.side,p.position)===0),
    allDefenderNeighboursFinished:defenderNeighbours.every(p=>p.used),
    fromBorder:border(from),toBorder:border(destination),
    blitz:c.blitz===true,
    closerPredicate:!!ball&&Math.max(Math.abs(destination.x-ball.x),Math.abs(destination.y-ball.y))<Math.max(Math.abs(from.x-ball.x),Math.abs(from.y-ball.y)),
    fromNextBall:nextBall(from),toNextBall:nextBall(destination),fromIsNextBall:nextBall(from),
    lastTurn:before.turns[attacker.side]===8,
    lastTeamToPlay:before.turns[attacker.side]===8&&before.turns[attacker.side===0?1:0]===8,
    destinationNearBoard:Math.min(destination.x,destination.y,match.width-1-destination.x,match.height-1-destination.y)<2,
    defenderHasZone:defender.posture==="standing"&&!defender.distracted&&!defender.boneHeadActive&&!defender.reallyStupidActive,
    defenderZones:defender.position?tackleZones(match,defender.side,defender.position):0,
    fromTouchdownArea:(attacker.side===0?match.width-1-from.x:from.x)<=attacker.ma,
    defenderCarrier:carrier===defender.id,attackerCarrier:carrier===attacker.id,
    fromZones:tackleZones(match,attacker.side,from),
    toZones:tackleZones(match,attacker.side,destination),
    teamHasBall:carrier!==null&&before.players.some(p=>p.id===carrier&&p.side===attacker.side),
    sameTeam:attacker.side===defender.side,
    attackerStrength:attacker.st,defenderStrength:defender.st,
    attackerBlock:attacker.skills.includes("Block"),attackerDodge:attacker.skills.includes("Dodge"),
    pilingOn:attacker.skills.includes("Piling On"),
    defenderWillBeProne:effect.defenderDown
  };
}
export type FollowRemainingContext=Omit<FollowContext,keyof ReturnType<typeof followStateFacts>>;
export function drefsanteFollowFromState(remaining:(c:Parameters<FollowDecision>[0])=>FollowRemainingContext):FollowDecision{
  return c=>chooseFollow({...remaining(c),...followStateFacts(c)});
}

function patchBlockPlayer(match:MatchState,id:string,changes:Partial<Player>):MatchState{
 return {...match,players:match.players.map(p=>p.id===id?{...p,...changes}:p)};
}
function blockHolds(match:MatchState,id:string){
 return match.ball.kind==="carried"&&match.ball.playerId===id;
}
function blockLooseAt(match:MatchState,p:Position){
 return match.ball.kind==="loose"&&match.ball.position.x===p.x&&match.ball.position.y===p.y;
}
function crowdPatch(injury:Injury):Partial<Player>{
 return {position:null,posture:"prone",availability:injury==="ko"||injury==="cas"?injury:"reserve"};
}
function blockInjuryPatch(outcome:Injury):Partial<Player>{
 return {posture:outcome==="stunned"?"stunned":"prone",...(outcome==="ko"||outcome==="cas"?{position:null,availability:outcome}:{})};
}
function shouldFollowBlock(before:MatchState,match:MatchState,attackerId:string,defenderId:string,destination:Position,effect:BlockEffect,follow:FollowDecision){
 const attacker=match.players.find(p=>p.id===attackerId)!,defender=match.players.find(p=>p.id===defenderId)!;
 return !effect.attackerDown&&attacker.posture==="standing"&&!match.players.some(p=>p.position?.x===destination.x&&p.position.y===destination.y)&&follow({before,match,attacker,defender,destination,effect});
}

type PhysicalBranch={match:MatchState;probability:number};
type PhysicalProjection={branches:PhysicalBranch[];unresolvedProbability:number};
function mergePhysical(branches:PhysicalBranch[]):PhysicalBranch[]{
 const merged=new Map<string,PhysicalBranch>();
 for(const b of branches){
  const key=JSON.stringify(b.match),old=merged.get(key);
  merged.set(key,{match:b.match,probability:(old?.probability??0)+b.probability});
 }
 return [...merged.values()];
}
function projectBlockBounce(b:PhysicalBranch,at:Position,rain:boolean,crowd=false):PhysicalProjection{
 const r=projectBallArrival(b.match,at,rain,crowd?"throwIn":"bounce");
 return {branches:r.branches.map(x=>({match:{...b.match,ball:x.ball},probability:b.probability*x.probability})),unresolvedProbability:b.probability*r.unresolvedProbability};
}
function projectCrowdInjury(niggling=0){
 const counts=new Map<Injury,number>();
 for(let total=2;total<=12;total++){
  const injury=classifyInjury(total,false,niggling);
  counts.set(injury,(counts.get(injury)??0)+6-Math.abs(7-total));
 }
 return [...counts].map(([injury,count])=>({injury,probability:count/36}));
}
// Push plan is fixed before execution, as in applyBlock. Follow decisions
// are evaluated separately on each resulting physical state.
export function projectBlockPush(s:MatchState,attackerId:string,defenderId:string,effect:BlockEffect,rain=false,follow:FollowDecision=()=>true):PhysicalProjection{
 const att=s.players.find(p=>p.id===attackerId),def=s.players.find(p=>p.id===defenderId);
 if(!att||!def)throw new Error("unknown player");
 blockDice(s,att,def);
 if(att.side!==s.activeSide)throw new Error("inactive attacker");
 let branches:PhysicalBranch[]=[{match:s,probability:1}],unresolvedProbability=0;
 if(!effect.push)return {branches,unresolvedProbability};
 const steps=planPush(s,att.position!,defenderId);
 for(const step of steps){
  const next:PhysicalBranch[]=[];
  const bounce=(b:PhysicalBranch,at:Position,crowd=false)=>{
   const r=projectBlockBounce(b,at,rain,crowd);
   next.push(...r.branches);unresolvedProbability+=r.unresolvedProbability;
  };
  for(const b of branches){
   if(step.crowd){
    const had=blockHolds(b.match,step.playerId);
    for(const injury of projectCrowdInjury()){
     const match=patchBlockPlayer(b.match,step.playerId,crowdPatch(injury.injury));
     const out={match,probability:b.probability*injury.probability};
     if(had)bounce({...out,match:{...match,ball:{kind:"offPitch"}}},step.from,true);
     else next.push(out);
    }
   }else{
    const match=patchBlockPlayer(b.match,step.playerId,{position:step.to});
    const out={...b,match};
    if(blockLooseAt(match,step.to))bounce(out,step.to);else next.push(out);
   }
  }
  branches=mergePhysical(next);
 }
 const next:PhysicalBranch[]=[];
 for(const b of branches){
  if(steps.length&&shouldFollowBlock(s,b.match,attackerId,defenderId,def.position!,effect,follow)){
   const match=patchBlockPlayer(b.match,attackerId,{position:def.position});
   const out={...b,match};
   if(blockLooseAt(match,def.position!)){
    const r=projectBlockBounce(out,def.position!,rain);
    next.push(...r.branches);unresolvedProbability+=r.unresolvedProbability;
   }else next.push(out);
  }else next.push(b);
 }
 return {branches:mergePhysical(next),unresolvedProbability};
}

export type BlockPhysicalBranch=PhysicalBranch & {turnover:boolean};
export function projectBlock(s:MatchState,attackerId:string,defenderId:string,effect:BlockEffect,rain=false,follow:FollowDecision=()=>true){
 const push=projectBlockPush(s,attackerId,defenderId,effect,rain,follow);
 let branches:BlockPhysicalBranch[]=push.branches.map(b=>({...b,turnover:false}));
 let unresolvedProbability=push.unresolvedProbability;
 const knockDown=(id:string,mightyBlow=false)=>{
  const next:BlockPhysicalBranch[]=[];
  for(const b of branches){
   const p=b.match.players.find(p=>p.id===id)!;
   if(!p.position){next.push(b);continue;}
   const had=blockHolds(b.match,id),turnover=b.turnover||p.side===b.match.activeSide;
   for(const injury of projectInjury(p.av,p.skills.includes("Thick Skull"),mightyBlow,p.nigglingInjuries??0)){
    const match=patchBlockPlayer(b.match,id,blockInjuryPatch(injury.outcome));
    const probability=b.probability*injury.probability;
    if(had){
     const r=projectBlockBounce({match:{...match,ball:{kind:"loose",position:p.position}},probability},p.position,rain);
     unresolvedProbability+=r.unresolvedProbability;
     next.push(...r.branches.map(x=>({...x,turnover})));
    }else next.push({match,probability,turnover});
   }
  }
  branches=[false,true].flatMap(turnover=>mergePhysical(next.filter(b=>b.turnover===turnover)).map(b=>({...b,turnover})));
 };
 if(effect.defenderDown)knockDown(defenderId,s.players.find(p=>p.id===attackerId)!.skills.includes("Mighty Blow"));
 if(effect.attackerDown)knockDown(attackerId);
 for(const b of branches)assertState(b.match);
 return {branches,unresolvedProbability};
}

import type {SelectiveDraw} from "./lugl-enumeration.js";
import {enumerateLugl} from "./lugl-enumeration.js";
import {replayLuglBallArrival} from "./ball-resolution.js";
import {replayLuglInjury,luglP2d6Ge} from "./lugl-injury-replay.js";
import {luglBlockDistribution} from "./lugl-block-distribution.js";
// Physical A1 push geometry with native categorical draws; native action parity remains to qualify.
export function replayLuglBlockEffect(s:MatchState,attackerId:string,defenderId:string,effect:BlockEffect,draw:SelectiveDraw,rain=false,follow:FollowDecision=()=>true,nativeDefensePush=false,frenzyContext=false){
  let match=s,turnover=false;const events:string[]=[];
  const player=(id:string)=>{const p=match.players.find(p=>p.id===id);if(!p)throw new Error("unknown player");return p;};
  const patch=(id:string,changes:Partial<Player>)=>{match=patchBlockPlayer(match,id,changes);};
  const holds=(id:string)=>blockHolds(match,id);
  const looseAt=(p:Position)=>blockLooseAt(match,p);
  function bounce(at:Position,crowd=false){
    match={...match,ball:replayLuglBallArrival(match,at,draw,rain,crowd?"throwIn":"bounce")};
  }
  const att=player(attackerId),def=player(defenderId);
  blockDice(match,att,def);
  if(att.side!==match.activeSide)throw new Error("inactive attacker");
  if(effect.push){
    const steps=planPush(match,att.position!,defenderId,nativeDefensePush?nativeDefenseCarrierPush(draw,attackerId,frenzyContext):undefined);
    for(const step of steps){
      if(step.crowd){
        const had=holds(step.playerId);
        const n=0;
        const cas=luglP2d6Ge(10-n),stun=Math.fround(1-luglP2d6Ge(8-n));
        const injury=(["stunned","ko","cas"] as const)[draw([stun,Math.fround(Math.fround(1-stun)-cas),cas])]!;
        patch(step.playerId,crowdPatch(injury));
        events.push("crowd:"+step.playerId+":"+injury);
        if(had){match={...match,ball:{kind:"offPitch"}};bounce(step.from,true);}
      }else{
        patch(step.playerId,{position:step.to});events.push("push:"+step.playerId);
        if(looseAt(step.to))bounce(step.to);
      }
    }
    if(steps.length&&shouldFollowBlock(s,match,attackerId,defenderId,def.position!,effect,follow)){
      patch(attackerId,{position:def.position});events.push("followUp");
      if(looseAt(def.position!))bounce(def.position!);
    }
  }
  function knockDown(id:string,mightyBlow=false){
    const p=player(id);if(!p.position)return;
    const had=holds(id),outcome=replayLuglInjury(p.av,p.skills.includes("Thick Skull"),mightyBlow,draw,p.nigglingInjuries??0);
    patch(id,blockInjuryPatch(outcome));
    if(p.side===match.activeSide)turnover=true;
    events.push("knockDown:"+id+":"+outcome);
    if(had){match={...match,ball:{kind:"loose",position:p.position}};bounce(p.position);}
  }
  if(effect.defenderDown)knockDown(defenderId,att.skills.includes("Mighty Blow"));
  if(effect.attackerDown)knockDown(attackerId);
  assertState(match);return {match,turnover,events};
}

export function projectLuglPhysicalBlock(s:MatchState,attackerId:string,defenderId:string,rain=false,follow:FollowDecision=()=>true,epsilon=0.01,maxOut=512){
 const att=s.players.find(p=>p.id===attackerId),def=s.players.find(p=>p.id===defenderId);
 if(!att||!def)throw new Error("unknown player");
 const dice=blockDice(s,att,def),dist=luglBlockDistribution(att,def,dice.count,dice.attackerChooses);
 return enumerateLugl(draw=>replayLuglBlockEffect(s,attackerId,defenderId,dist[draw(dist.map(d=>d.probability))]!.effect,draw,rain,follow),epsilon,maxOut);
}
