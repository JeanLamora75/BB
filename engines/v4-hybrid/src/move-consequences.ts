import { assertState, type MatchState } from "./state.js";
import { finishActivation, type TurnState } from "./activation.js";
import { resolveInjury, type Injury } from "./injury.js";
import { resolveBounce } from "./ball-resolution.js";
import type { MoveTransition } from "./move-transition.js";

export type ConsequenceResult = Readonly<{
  turn: TurnState; seed: number; turnover: boolean;
  injury: Injury | null; removed: { playerId: string; reason: "ko" | "cas" } | null;
  ballEvents: readonly string[]; scoreCheck: string | null;
}>;
export function resolveMoveConsequences(m: MoveTransition, rain = false): ConsequenceResult {
  let turn = m.turn, seed = m.rolls.seed;
  let injury: Injury | null = null;
  let removed: ConsequenceResult["removed"] = null;
  let ballEvents: readonly string[] = [];
  let turnover = false, scoreCheck: string | null = null;
  const c = m.continuation;
  if (c.kind === "knockDown") {
    const p = turn.match.players.find(p => p.id === c.playerId);
    if (!p || !p.position) throw new Error("invalid knockdown target");
    const at = p.position;
    const r = resolveInjury(p.av, p.skills.includes("Thick Skull"), seed);
    seed = r.seed; injury = r.outcome;
    if (injury === "ko" || injury === "cas") removed = { playerId: p.id, reason: injury };
    const hadBall = turn.match.ball.kind === "carried" && turn.match.ball.playerId === p.id;
    let match: MatchState = { ...turn.match,
      players: turn.match.players.map(q => q.id === p.id ? {
        ...q, posture: injury === "stunned" ? "stunned" : "prone",
        position: removed ? null : q.position,
        ...(removed ? { availability: removed.reason } : {})
      } : q),
      ball: hadBall ? { kind: "loose", position: at } : turn.match.ball };
    if (hadBall) {
      const b = resolveBounce(match, at, seed, rain);
      seed = b.seed; ballEvents = b.events; match = { ...match, ball: b.ball };
    }
    turn = finishActivation({ ...turn, match }); turnover = true;
  } else if (c.kind === "bounce") {
    const b = resolveBounce(turn.match, c.position, seed, rain);
    seed = b.seed; ballEvents = b.events;
    turn = finishActivation({ ...turn, match: { ...turn.match, ball: b.ball } });
    turnover = true;
  } else if (c.kind === "checkScore") scoreCheck = c.playerId;
  assertState(turn.match);
  return { turn, seed, turnover, injury, removed, ballEvents, scoreCheck };
}
// Caller must persist reroll context, and consume turnover
// or scoreCheck before selecting another activation. Drive lifecycle is pending.
