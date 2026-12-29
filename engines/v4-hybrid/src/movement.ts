import { onPitch, type Position } from "./state.js";
import type { TurnState } from "./activation.js";

// A1 deterministic subset only. Risky movement must use the later dice resolver.
export function stepWithoutRoll(t: TurnState, destination: Position): TurnState {
  const a = t.activation;
  if (!a || a.kind !== "move") throw new Error("move activation required");
  const p = t.match.players.find(p => p.id === a.playerId);
  if (!p || !p.position || p.posture !== "standing") throw new Error("standing player required");
  const origin = p.position;
  const distance = (x: Position, y: Position) => Math.max(Math.abs(x.x-y.x), Math.abs(x.y-y.y));
  if (!onPitch(t.match, destination) || distance(origin, destination) !== 1)
    throw new Error("invalid adjacent destination");
  if (t.match.players.some(q => q.position && distance(q.position, destination) === 0))
    throw new Error("occupied destination");
  if (a.movementSpent >= p.ma) throw new Error("rush requires dice resolver");
  if (t.match.players.some(q => q.side !== p.side && q.posture === "standing" &&
      q.position && distance(q.position, origin) === 1))
    throw new Error("potential dodge requires dice resolver");
  if (t.match.ball.kind === "loose" && distance(t.match.ball.position, destination) === 0)
    throw new Error("pickup requires dice resolver");
  // End-zone handling belongs to the scoring/drive transition, not this subset.
  if (t.match.ball.kind === "carried" && t.match.ball.playerId === p.id &&
      (destination.x === 0 || destination.x === t.match.width - 1))
    throw new Error("end-zone movement requires scoring resolver");
  return { ...t, activation: { ...a, movementSpent: a.movementSpent + 1 },
    match: { ...t.match, players: t.match.players.map(q => q.id === p.id
      ? { ...q, position: { ...destination } } : q) } };
}
