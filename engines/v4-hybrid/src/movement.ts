import type { Position } from "./state.js";
import type { TurnState } from "./activation.js";
import { prepareMove } from "./move-checks.js";

// A1 deterministic subset; shared preparation is also used by future projection.
export function stepWithoutRoll(t: TurnState, destination: Position): TurnState {
  const checks = prepareMove(t, destination);
  if (checks.length) throw new Error(checks[0]!.kind + " requires dice resolver");
  const a = t.activation!;
  // Scoring and drive transitions are not implemented yet.
  if (t.match.ball.kind === "carried" && t.match.ball.playerId === a.playerId &&
      (destination.x === 0 || destination.x === t.match.width - 1))
    throw new Error("end-zone movement requires scoring resolver");
  return { ...t, activation: { ...a, movementSpent: a.movementSpent + 1 },
    match: { ...t.match, players: t.match.players.map(q => q.id === a.playerId
      ? { ...q, position: { ...destination } } : q) } };
}
