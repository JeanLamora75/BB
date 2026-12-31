import { onPitch, hasNoHands, type Position, type MatchState, type Side } from "./state.js";
import type { TurnState } from "./activation.js";
import { dodgeCheck, pickupCheck, rushCheck, type Check } from "./dice.js";

export type MoveCheck = Readonly<{ kind: "dodge" | "rush" | "pickup" | "leap"; check: Check; automaticFailure?: boolean }>;
export function distance(a: Position, b: Position): number {
  return Math.max(Math.abs(a.x-b.x), Math.abs(a.y-b.y));
}
// Ordinary tackle zones only; skill/status exceptions need the later rule context.
export function tackleZones(s: MatchState, side: Side, at: Position): number {
  return s.players.filter(p => p.side !== side && p.posture === "standing" && !p.distracted &&
    p.position !== null && distance(p.position, at) === 1).length;
}
export function prepareMove(t: TurnState, destination: Position, blizzard = false): readonly MoveCheck[] {
  const a = t.activation;
  if (!a || !["move","blitz","pass","handoff","foul"].includes(a.kind)) throw new Error("move or blitz or transfer activation required");
  const p = t.match.players.find(p => p.id === a.playerId);
  if (!p || !p.position || p.posture !== "standing") throw new Error("standing player required");
  if (!onPitch(t.match, destination) || distance(p.position, destination) !== 1)
    throw new Error("invalid adjacent destination");
  if (t.match.players.some(q => q.position && distance(q.position, destination) === 0))
    throw new Error("occupied destination");
  if (a.movementSpent >= p.ma + (p.skills.includes("Sprint") ? 3 : 2))
    throw new Error("movement exhausted");
  const checks: MoveCheck[] = [];
  const zones = tackleZones(t.match, p.side, destination);
  // Order must be verified against native BB2016 before qualification.
  if (a.movementSpent >= p.ma) checks.push({ kind: "rush", check: rushCheck(blizzard) });
  if (tackleZones(t.match, p.side, p.position) > 0)
    checks.push({ kind: "dodge", check: dodgeCheck(p.ag, zones) });
  if (t.match.ball.kind === "loose" && distance(t.match.ball.position, destination) === 0)
    checks.push({ kind: "pickup", check: pickupCheck(p.ag, zones), ...(hasNoHands(p)?{automaticFailure:true}:{}) });
  return checks;
}
