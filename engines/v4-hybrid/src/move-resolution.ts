import { resolveCheck, probability } from "./dice.js";
import type { MoveCheck } from "./move-checks.js";

export type MoveRollState = Readonly<{
  seed: number; dodge: boolean; sureFeet: boolean; sureHands: boolean;
  teamRerolls: number; teamRerollUsed: boolean;
}>;
export type RollEvent = Readonly<{
  kind: MoveCheck["kind"]; die: number; success: boolean;
  source: "initial" | "skill" | "team";
}>;
export type MoveRollResult = Readonly<{
  state: MoveRollState; events: readonly RollEvent[];
  failure: MoveCheck["kind"] | null;
}>;
export type TeamRerollPolicy = (check: MoveCheck, state: MoveRollState) => boolean;

// Reproduces ordinary skill-first sequence of LUGL game.rs exec_move.
// Pro and skill exceptions require separate rule handling.
// No state transition is hidden here: failure is returned to the caller.
export function resolveMoveChecks(
  checks: readonly MoveCheck[], initial: MoveRollState, useTeam: TeamRerollPolicy
): MoveRollResult {
  let state = { ...initial };
  const events: RollEvent[] = [];
  if (!Number.isSafeInteger(state.teamRerolls) || state.teamRerolls < 0)
    throw new Error("invalid reroll stock");
  for (const check of checks) {
    if(check.automaticFailure)return {state,events,failure:check.kind};
    const roll = (source: RollEvent["source"]) => {
      const r = resolveCheck(check.check, state.seed);
      state = { ...state, seed: r.seed };
      events.push({ kind: check.kind, die: r.die, success: r.success, source });
      return r.success;
    };
    if (roll("initial")) continue;
    const retry = chooseMoveRetry(check,state,useTeam);
    if(retry){
      state=retry.state;
      if(roll(retry.source))continue;
    }
    return { state, events, failure: check.kind };
  }
  return { state, events, failure: null };
}

import {canUseTeamReroll,consumeTeamReroll,type TurnState} from "./activation.js";
import {wantsOrdinaryTeamReroll,type OrdinaryRerollFacts} from "./ordinary-reroll-policy.js";

export function resolveMoveChecksDrefsante(
 t:TurnState,checks:readonly MoveCheck[],
 initial:Omit<MoveRollState,"teamRerolls"|"teamRerollUsed">,
 facts:(check:MoveCheck,state:MoveRollState)=>OrdinaryRerollFacts
){
 const result=resolveMoveChecks(checks,{
  ...initial,teamRerolls:t.match.rerolls[t.match.activeSide],
  teamRerollUsed:!canUseTeamReroll(t)
 },(check,state)=>wantsOrdinaryTeamReroll(t,facts(check,state)));
 const spent=result.events.some(e=>e.source==="team");
 return {...result,turn:spent?consumeTeamReroll(t):t};
}
// Caller preserves returned skill flags across checks of the same activation.
// Physical movement, failure and ball transitions remain caller responsibilities.

type Retry = {source:"skill"|"team";state:MoveRollState};
function chooseMoveRetry(check:MoveCheck,state:MoveRollState,useTeam:TeamRerollPolicy):Retry|null{
 const skill=check.kind==="dodge"?"dodge":check.kind==="rush"?"sureFeet":check.kind==="pickup"?"sureHands":null;
 if(skill!==null&&state[skill])return {source:"skill",state:{...state,[skill]:false}};
 if(!state.teamRerollUsed&&state.teamRerolls>0&&useTeam(check,state))
  return {source:"team",state:{...state,teamRerollUsed:true,teamRerolls:state.teamRerolls-1}};
 return null;
}

export type ProjectedMoveState=Omit<MoveRollState,"seed">;
export type MoveProjectionBranch={state:ProjectedMoveState;probability:number;failure:MoveCheck["kind"]|null};
// Policies must depend on resources and check context, not sampled RNG state.
export function projectMoveChecks(checks:readonly MoveCheck[],initial:ProjectedMoveState,
 useTeam:(check:MoveCheck,state:ProjectedMoveState)=>boolean):MoveProjectionBranch[]{
 if(!Number.isSafeInteger(initial.teamRerolls)||initial.teamRerolls<0)throw new Error("invalid reroll stock");
 const strip=({seed,...state}:MoveRollState):ProjectedMoveState=>state;
 let branches:MoveProjectionBranch[]=[{state:{...initial},probability:1,failure:null}];
 for(const check of checks){
  const p=probability(check.check),next:MoveProjectionBranch[]=[];
  for(const b of branches){
   if(b.failure!==null){next.push(b);continue;}
   if(check.automaticFailure){next.push({...b,failure:check.kind});continue;}
   const add=(state:ProjectedMoveState,weight:number,failure:MoveProjectionBranch["failure"])=>{
    if(weight>0)next.push({state,probability:b.probability*weight,failure});
   };
   add(b.state,p,null);
   if(p===1)continue;
   const retry=chooseMoveRetry(check,{...b.state,seed:0},(c,s)=>useTeam(c,strip(s)));
   if(!retry)add(b.state,1-p,check.kind);
   else{
    const state=strip(retry.state);
    add(state,(1-p)*p,null);
    add(state,(1-p)*(1-p),check.kind);
   }
  }
  const merged=new Map<string,MoveProjectionBranch>();
  for(const b of next){
   const s=b.state,key=JSON.stringify([b.failure,s.dodge,s.sureFeet,s.sureHands,s.teamRerolls,s.teamRerollUsed]);
   const old=merged.get(key);
   merged.set(key,old?{...old,probability:old.probability+b.probability}:b);
  }
  branches=[...merged.values()];
 }
 return branches;
}

export function projectMoveChecksDrefsante(
 t:TurnState,checks:readonly MoveCheck[],
 initial:Omit<ProjectedMoveState,"teamRerolls"|"teamRerollUsed">,
 facts:(check:MoveCheck,state:ProjectedMoveState)=>OrdinaryRerollFacts
){
 const branches=projectMoveChecks(checks,{
  ...initial,teamRerolls:t.match.rerolls[t.match.activeSide],
  teamRerollUsed:!canUseTeamReroll(t)
 },(check,state)=>wantsOrdinaryTeamReroll(t,facts(check,state)));
 return branches.map(b=>({...b,turn:b.state.teamRerolls<t.match.rerolls[t.match.activeSide]?consumeTeamReroll(t):t}));
}

import type {SelectiveDraw} from "./lugl-enumeration.js";
// Replay ordinary checks without merging intermediate branches.
// The caller supplies the reroll policy; no policy is inferred from probability.
export function replayMoveChecks(checks:readonly MoveCheck[],initial:ProjectedMoveState,
 useTeam:(check:MoveCheck,state:ProjectedMoveState)=>boolean,draw:SelectiveDraw){
 let state={...initial};
 const strip=({seed,...rest}:MoveRollState):ProjectedMoveState=>rest;
 for(const check of checks){
  if(check.automaticFailure)return {state,failure:check.kind};
  const p=Math.fround(probability(check.check));
  const roll=()=>draw([Math.fround(1-p),p])===1;
  if(roll())continue;
  const retry=chooseMoveRetry(check,{...state,seed:0},(c,s)=>useTeam(c,strip(s)));
  if(retry){state=strip(retry.state);if(roll())continue;}
  return {state,failure:check.kind};
 }
 return {state,failure:null};
}
