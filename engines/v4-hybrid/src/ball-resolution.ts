import { hasNoHands, nextRandom, rollD6, onPitch, type MatchState, type Position, type Ball } from "./state.js";
import { tackleZones } from "./move-checks.js";
import { agilityTarget, resolveCheck, probability } from "./dice.js";
type Pending = { kind: "bounce" | "throwIn" | "arrive"; at: Position };
export type BallResolution = { ball: Ball; seed: number; events: readonly string[] };
const dirs = [-1,0,1].flatMap(x => [-1,0,1].filter(y => x !== 0 || y !== 0).map(y => ({x,y})));
export function uniform(seed: number, n: number) {
  const limit = Math.floor(4294967295/n)*n;
  for (;;) {
    const r = nextRandom(seed); seed = r.seed;
    if (r.value <= limit) return { seed, value: (r.value-1)%n };
  }
}
const add = (a: Position,b: Position): Position => ({x:a.x+b.x,y:a.y+b.y});
// Ordinary BB2016 bounce/throw-in sequence from LUGL game.rs 1350-1450.
// Explicit diagnostic on excessive recursion rather than assigning a fictitious carrier.
export function resolveBallArrival(s: MatchState, from: Position, seed: number, rain = false, initialKind: "bounce" | "arrive" | "throwIn" = "arrive"): BallResolution {
  if (!onPitch(s,from)) throw new Error("bounce origin outside pitch");
  let pending: Pending = {kind:initialKind,at:from};
  const events: string[] = [];
  const occupant = (at: Position) => s.players.find(p => p.position?.x === at.x && p.position?.y === at.y);
  for (let depth=0; depth<128; depth++) {
    const at = pending.at;
    if (pending.kind === "bounce") {
      const r=uniform(seed,8); seed=r.seed;
      const to=add(at,dirs[r.value]!);
      pending=onPitch(s,to)?{kind:"arrive",at:to}:{kind:"throwIn",at};
      events.push("bounce"); continue;
    }
    if (pending.kind === "throwIn") {
      const options=throwInDirections(s,at);
      const d=uniform(seed,3), a=rollD6(d.seed), b=rollD6(a.seed); seed=b.seed;
      pending=throwInDestination(s,at,options[d.value]!,a.value+b.value,occupant);
      events.push("throwIn");continue;
    }
    const p=occupant(at);
    if(!p) return {ball:{kind:"loose",position:at},seed,events};
    if(p.posture==="standing"&&!hasNoHands(p)){
      const check=catchCheck(s,p,at,rain);
      let r=resolveCheck(check,seed);seed=r.seed;
      if(!r.success&&p.skills.includes("Catch")){r=resolveCheck(check,seed);seed=r.seed;}
      events.push(r.success?"catch":"failedCatch");
      if(r.success)return {ball:{kind:"carried",playerId:p.id},seed,events};
    }
    pending={kind:"bounce",at};
  }
  throw new Error("ball resolution exceeded diagnostic guard");
}

export function resolveBounce(s: MatchState, from: Position, seed: number, rain = false): BallResolution {
  return resolveBallArrival(s, from, seed, rain, "bounce");
}

export function resolveThrowIn(s: MatchState, from: Position, seed: number, rain=false): BallResolution {
 return resolveBallArrival(s,from,seed,rain,"throwIn");
}

function throwInDirections(s:MatchState,at:Position){
 const cx=at.x===0||at.x===s.width-1, cy=at.y===0||at.y===s.height-1;
 const ix=at.x===0?1:-1, iy=at.y===0?1:-1;
 const options=cx&&cy?[{x:ix,y:0},{x:ix,y:iy},{x:0,y:iy}]:
   cy?[-1,0,1].map(x=>({x,y:iy})):cx?[-1,0,1].map(y=>({x:ix,y})):null;
 if (!options) throw new Error("throw-in origin not on edge");

 return options;
}
function throwInDestination(s:MatchState,at:Position,direction:Position,distance:number,occupant:(at:Position)=>unknown):Pending{
      let p=at, out=false;
      for(let i=0;i<distance;i++){
        const q=add(p,direction);
        if(!onPitch(s,q)){out=true;break;} p=q;
      }
      return {kind:out?"throwIn":occupant(p)?"arrive":"bounce",at:p};

}
function catchCheck(s:MatchState,p:MatchState["players"][number],at:Position,rain:boolean){
 return {target:agilityTarget(p.ag),modifier:-tackleZones(s,p.side,at)-(rain?1:0)};
}
export type BallProjection={branches:ReadonlyArray<{ball:Ball;probability:number}>;unresolvedProbability:number};
// Same 128-transition diagnostic boundary as execution. Residual mass is explicit,
// never reassigned to a fictitious ball location.
export function projectBallArrival(s:MatchState,from:Position,rain=false,initialKind:Pending["kind"]="arrive"):BallProjection{
 if(!onPitch(s,from))throw new Error("bounce origin outside pitch");
 const occupant=(at:Position)=>s.players.find(p=>p.position?.x===at.x&&p.position?.y===at.y);
 type Weighted={pending:Pending;weight:number};
 let frontier=new Map<string,Weighted>([["initial",{pending:{kind:initialKind,at:from},weight:1}]]);
 const terminal=new Map<string,{ball:Ball;probability:number}>();
 const finish=(ball:Ball,weight:number)=>{
  const key=JSON.stringify(ball),old=terminal.get(key);
  terminal.set(key,{ball,probability:(old?.probability??0)+weight});
 };
 for(let depth=0;depth<128&&frontier.size;depth++){
  const next=new Map<string,Weighted>();
  const addPending=(pending:Pending,weight:number)=>{
   if(weight===0)return;
   const key=JSON.stringify([pending.kind,pending.at.x,pending.at.y]),old=next.get(key);
   next.set(key,{pending,weight:(old?.weight??0)+weight});
  };
  for(const {pending,weight} of frontier.values()){
   const at=pending.at;
   if(pending.kind==="bounce"){
    for(const dir of dirs){
     const to=add(at,dir);
     addPending(onPitch(s,to)?{kind:"arrive",at:to}:{kind:"throwIn",at},weight/8);
    }
   }else if(pending.kind==="throwIn"){
    for(const dir of throwInDirections(s,at))for(let distance=2;distance<=12;distance++)
     addPending(throwInDestination(s,at,dir,distance,occupant),weight*(6-Math.abs(7-distance))/108);
   }else{
    const p=occupant(at);
    if(!p){finish({kind:"loose",position:at},weight);continue;}
    let chance=p.posture==="standing"&&!hasNoHands(p)?probability(catchCheck(s,p,at,rain)):0;
    if(p.posture==="standing"&&!hasNoHands(p)&&p.skills.includes("Catch"))chance=1-(1-chance)**2;
    if(chance>0)finish({kind:"carried",playerId:p.id},weight*chance);
    addPending({kind:"bounce",at},weight*(1-chance));
   }
  }
  frontier=next;
 }
 return {branches:[...terminal.values()],unresolvedProbability:[...frontier.values()].reduce((sum,b)=>sum+b.weight,0)};
}

import type {SelectiveDraw} from "./lugl-enumeration.js";
import {luglDirs} from "./lugl-pass-geometry.js";
import {luglPmf2d6} from "./lugl-injury-replay.js";
// Reuse physical geometry and catch modifiers from A1, but preserve each draw.
// Native depth fallback is isolated from A1's diagnostic guard.
export function replayLuglBallArrival(s:MatchState,from:Position,draw:SelectiveDraw,rain=false,initialKind:Pending["kind"]="arrive",catchModifier=0):Ball{
 const occupant=(at:Position)=>s.players.find(p=>p.position?.x===at.x&&p.position?.y===at.y);
 const fallback=(at:Position):Ball=>{
  const q={x:Math.max(0,Math.min(s.width-1,at.x)),y:Math.max(0,Math.min(s.height-1,at.y))};
  const center={x:Math.floor(s.width/2),y:Math.floor(s.height/2)};
  const loose=occupant(q)?center:q;
  if(!occupant(loose))return {kind:"loose",position:loose};
  const p=s.players.find(p=>p.position&&p.posture==="standing"&&!hasNoHands(p));
  return p?{kind:"carried",playerId:p.id}:{kind:"offPitch"};
 };
 const arrive=(at:Position,depth:number):Ball=>{
  if(depth>12)return fallback(at);
  if(!onPitch(s,at))return throwIn({x:Math.max(0,Math.min(s.width-1,at.x)),y:Math.max(0,Math.min(s.height-1,at.y))},depth);
  const p=occupant(at);
  if(!p)return {kind:"loose",position:at};
  if(p.posture==="standing"&&!hasNoHands(p)){
   const check=catchCheck(s,p,at,rain);
   const chance=Math.fround(probability({...check,modifier:check.modifier+(depth===0?catchModifier:0)}));
   const roll=()=>draw([Math.fround(1-chance),chance])===1;
   if(roll()||(p.skills.includes("Catch")&&roll()))return {kind:"carried",playerId:p.id};
  }
  return bounce(at,depth+1);
 };
 const bounce=(at:Position,depth:number):Ball=>{
  const to=add(at,luglDirs[draw(Array(8).fill(0.125))]!);
  return !onPitch(s,to)&&depth<=12?throwIn(at,depth):arrive(to,depth);
 };
 const throwIn=(at:Position,depth:number):Ball=>{
  if(depth>12)return fallback(at);
  const direction=throwInDirections(s,at)[draw(Array(3).fill(Math.fround(1/3)))]!;
  const distance=draw(Array.from({length:11},(_,i)=>luglPmf2d6(i+2)))+2;
  const next=throwInDestination(s,at,direction,distance,occupant);
  return next.kind==="throwIn"?throwIn(next.at,depth+1):next.kind==="bounce"?bounce(next.at,depth+1):arrive(next.at,depth+1);
 };
 if(!onPitch(s,from)&&initialKind!=="arrive")throw new Error("bounce origin outside pitch");
 return initialKind==="bounce"?bounce(from,0):initialKind==="throwIn"?throwIn(from,0):arrive(from,0);
}
