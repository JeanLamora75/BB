import { beginTurn, finishActivation, type TurnState } from "./activation.js";
import type { MatchState, Side } from "./state.js";
export type TurnBoundary =
  | { kind: "turn"; context: TurnContext }
  | { kind: "halfTime"; match: MatchState }
  | { kind: "fullTime"; match: MatchState };
// Snapshot stunned players at turn start: players stunned during their own
// turn must not recover at the end of that same turn.
export type TurnContext = Readonly<{ turn: TurnState; recoverAtEnd: readonly string[] }>;
export function openTurn(match: MatchState): TurnContext {
  return { turn: beginTurn(match), recoverAtEnd: match.players.filter(p =>
    p.side === match.activeSide && p.position !== null && p.posture === "stunned").map(p => p.id) };
}
export function closeTurn(context: TurnContext, reason: "voluntary" | "turnover"): TurnBoundary {
  let t = context.turn;
  if (t.activation) {
    if (reason === "voluntary") throw new Error("finish activation before ending turn");
    t = finishActivation(t);
  }
  const recover = new Set(context.recoverAtEnd);
  const match: MatchState = { ...t.match, players: t.match.players.map(p =>
    p.side === t.match.activeSide && p.posture === "stunned" && recover.has(p.id)
      ? { ...p, posture: "prone" } : p) };
  if (match.turns[0] === 8 && match.turns[1] === 8)
    return { kind: match.half === 1 ? "halfTime" : "fullTime", match };
  const opponent: Side = match.activeSide === 0 ? 1 : 0;
  if (match.turns[opponent] >= 8) throw new Error("invalid alternating turn sequence");
  return { kind: "turn", context: openTurn({ ...match, activeSide: opponent }) };
}
// Half-time and touchdown boundaries require a new drive, not an implicit
// continuation of the old pitch. Setup and reroll restoration are pending.
