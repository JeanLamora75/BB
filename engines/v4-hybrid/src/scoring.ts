import { assertState, type MatchState, type Side } from "./state.js";
export type Touchdown = Readonly<{ kind: "touchdown"; scorer: string; side: Side;
  receivingSide: Side; match: MatchState }>;
export function detectTouchdown(match: MatchState): Touchdown | null {
  if (match.ball.kind !== "carried") return null;
  const id = match.ball.playerId;
  const p = match.players.find(p => p.id === id);
  if (!p || !p.position || p.posture !== "standing") throw new Error("invalid carrier");
  // Same orientation as LUGL setup: side 0 advances towards increasing x.
  if (p.position.x !== (p.side === 0 ? match.width-1 : 0)) return null;
  const score: [number,number] = [...match.score]; score[p.side]++;
  const next: MatchState = { ...match, score, ball: { kind: "offPitch" } };
  assertState(next);
  return { kind: "touchdown", scorer: id, side: p.side,
    receivingSide: p.side === 0 ? 1 : 0, match: next };
}
// A touchdown is a boundary, not a new drive. The caller must close the
// current turn and determine whether a kickoff or half/full-time follows.
