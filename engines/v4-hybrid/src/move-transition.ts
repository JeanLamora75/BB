import type { Position } from "./state.js";
import type { TurnState } from "./activation.js";
import { prepareMove } from "./move-checks.js";
import { resolveMoveChecks, type MoveRollState, type TeamRerollPolicy, type RollEvent } from "./move-resolution.js";

export type MoveContinuation =
  | { kind: "complete" }
  | { kind: "knockDown"; playerId: string; turnover: true }
  | { kind: "bounce"; position: Position; turnover: true }
  | { kind: "checkScore"; playerId: string };
export type MoveTransition = Readonly<{
  turn: TurnState; rolls: MoveRollState; events: readonly RollEvent[];
  continuation: MoveContinuation;
}>;

// Pending consequences must be resolved before another action is selected.
// In particular knockDown must resolve armour, injury and ball loss.
export function resolveMoveStep(t: TurnState, destination: Position,
  rolls: MoveRollState, useTeam: TeamRerollPolicy, blizzard = false): MoveTransition {
  const checks = prepareMove(t, destination, blizzard);
  const a = t.activation!;
  const side = t.match.activeSide;
  if (rolls.teamRerolls !== t.match.rerolls[side]) throw new Error("reroll stock mismatch");
  const r = resolveMoveChecks(checks, rolls, useTeam);
  const rerolls: [number, number] = [...t.match.rerolls];
  rerolls[side] = r.state.teamRerolls;
  const ball = r.failure === null && checks.some(c => c.kind === "pickup")
    ? { kind: "carried" as const, playerId: a.playerId } : t.match.ball;
  const turn: TurnState = { ...t, activation: { ...a, movementSpent: a.movementSpent + 1 },
    match: { ...t.match, rerolls, ball, players: t.match.players.map(p =>
      p.id === a.playerId ? { ...p, position: { ...destination } } : p) } };
  let continuation: MoveContinuation = { kind: "complete" };
  if (r.failure === "rush" || r.failure === "dodge")
    continuation = { kind: "knockDown", playerId: a.playerId, turnover: true };
  else if (r.failure === "pickup")
    continuation = { kind: "bounce", position: { ...destination }, turnover: true };
  else if (ball.kind === "carried" && ball.playerId === a.playerId &&
      (destination.x === 0 || destination.x === t.match.width - 1))
    continuation = { kind: "checkScore", playerId: a.playerId };
  return { turn, rolls: r.state, events: r.events, continuation };
}
