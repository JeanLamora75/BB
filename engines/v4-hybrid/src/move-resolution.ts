import { resolveCheck } from "./dice.js";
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
    const roll = (source: RollEvent["source"]) => {
      const r = resolveCheck(check.check, state.seed);
      state = { ...state, seed: r.seed };
      events.push({ kind: check.kind, die: r.die, success: r.success, source });
      return r.success;
    };
    if (roll("initial")) continue;
    const skill = check.kind === "dodge" ? "dodge" :
      check.kind === "rush" ? "sureFeet" : "sureHands";
    if (state[skill]) {
      state = { ...state, [skill]: false };
      if (roll("skill")) continue;
    } else if (!state.teamRerollUsed && state.teamRerolls > 0 && useTeam(check, state)) {
      state = { ...state, teamRerollUsed: true, teamRerolls: state.teamRerolls - 1 };
      if (roll("team")) continue;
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
