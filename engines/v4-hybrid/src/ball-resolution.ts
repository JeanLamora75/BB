import { nextRandom, rollD6, onPitch, type MatchState, type Position, type Ball } from "./state.js";
import { tackleZones } from "./move-checks.js";
import { agilityTarget, resolveCheck } from "./dice.js";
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
      const cx=at.x===0||at.x===s.width-1, cy=at.y===0||at.y===s.height-1;
      const ix=at.x===0?1:-1, iy=at.y===0?1:-1;
      const options=cx&&cy?[{x:ix,y:0},{x:ix,y:iy},{x:0,y:iy}]:
        cy?[-1,0,1].map(x=>({x,y:iy})):cx?[-1,0,1].map(y=>({x:ix,y})):null;
      if (!options) throw new Error("throw-in origin not on edge");
      const d=uniform(seed,3), a=rollD6(d.seed), b=rollD6(a.seed); seed=b.seed;
      let p=at, out=false;
      for(let i=0;i<a.value+b.value;i++){
        const q=add(p,options[d.value]!);
        if(!onPitch(s,q)){out=true;break;} p=q;
      }
      pending={kind:out?"throwIn":occupant(p)?"arrive":"bounce",at:p};
      events.push("throwIn");continue;
    }
    const p=occupant(at);
    if(!p) return {ball:{kind:"loose",position:at},seed,events};
    if(p.posture==="standing"){
      const check={target:agilityTarget(p.ag),modifier:-tackleZones(s,p.side,at)-(rain?1:0)};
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
