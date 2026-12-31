import { assertState, rollD6, type MatchState, type Side } from "./state.js";
export function prepareDrive(match: MatchState, seed: number) {
  const recovered: string[] = [];
  const players = match.players.map(p => {
    if (p.availability === "cas" || p.availability === "sentOff" || p.availability === "missNext" || p.availability === "dead") return p;
    if (p.availability === "ko") {
      const r = rollD6(seed); seed = r.seed;
      if (r.value < 4) return p;
      recovered.push(p.id);
    }
    return { ...p, position: null, posture: "standing" as const,
      used: false, availability: "reserve" as const };
  });
  const next: MatchState = { ...match, players, ball: { kind: "offPitch" } };
  assertState(next);
  return { match: next, seed, recovered };
}
export function prepareSecondHalf(match: MatchState, receivingSide: Side,
  initialRerolls: readonly [number, number], seed: number) {
  if (match.half !== 1 || match.turns.some(t => t !== 8))
    throw new Error("not at half-time");
  return prepareDrive({ ...match, half: 2, activeSide: receivingSide,
    turns: [0,0], rerolls: [...initialRerolls] }, seed);
}
// Setup, kickoff, weather modifiers and kickoff events are separate transitions.
