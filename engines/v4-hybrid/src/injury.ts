import { rollD6 } from "./state.js";
export type Injury = "prone" | "stunned" | "ko" | "cas";
export type InjuryResult = Readonly<{ seed: number; armour: number; injuryRoll: number | null; outcome: Injury }>;
export function twoD6(seed: number) {
  const a = rollD6(seed), b = rollD6(a.seed);
  return { seed: b.seed, value: a.value + b.value };
}
// V4 AV is the classic characteristic, not LUGL's minimum breaking roll.
// Mighty Blow is spent on armour only when necessary; otherwise on injury.
export function classifyInjury(total: number, thickSkull: boolean): Injury {
  if (!Number.isInteger(total) || total < 2 || total > 12) throw new Error("invalid injury roll");
  return total >= 10 ? "cas" : total >= (thickSkull ? 9 : 8) ? "ko" : "stunned";
}
export function resolveInjury(av: number, thickSkull: boolean, seed: number, mightyBlow = false): InjuryResult {
  if (!Number.isInteger(av) || av < 1 || av > 12) throw new Error("invalid armour");
  const a = twoD6(seed);
  if (a.value + Number(mightyBlow) <= av) return { seed: a.seed, armour: a.value, injuryRoll: null, outcome: "prone" };
  const b = twoD6(a.seed);
  return { seed: b.seed, armour: a.value, injuryRoll: b.value, outcome: classifyInjury(Math.min(12,b.value + Number(mightyBlow && a.value > av)), thickSkull) };
}
