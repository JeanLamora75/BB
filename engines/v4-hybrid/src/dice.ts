import { rollD6 } from "./state.js";

export type Check = Readonly<{ target: number; modifier: number }>;
export function succeeds(check: Check, die: number): boolean {
  if (!Number.isInteger(die) || die < 1 || die > 6) throw new Error("invalid d6");
  if (!Number.isInteger(check.target) || !Number.isInteger(check.modifier))
    throw new Error("invalid check");
  return die === 6 || (die !== 1 && die + check.modifier >= check.target);
}
export function probability(check: Check): number {
  let count = 0;
  for (let die = 1; die <= 6; die++) if (succeeds(check, die)) count++;
  return count / 6;
}
export function agilityTarget(ag: number): number {
  if (!Number.isInteger(ag) || ag < 1 || ag > 10) throw new Error("invalid agility");
  return Math.max(1, Math.min(6, 7 - ag));
}
function validateZones(zones: number): void {
  if (!Number.isInteger(zones) || zones < 0 || zones > 8) throw new Error("invalid tackle zones");
}
// Ordinary BB2016 checks; skills, weather and exceptional modifiers are supplied
// by the future rule context. These functions do not decide whether a roll is needed.
export function dodgeCheck(ag: number, destinationZones: number, extraModifier = 0): Check {
  validateZones(destinationZones);
  return { target: agilityTarget(ag), modifier: 1 - destinationZones + extraModifier };
}
export function pickupCheck(ag: number, destinationZones: number, extraModifier = 0): Check {
  validateZones(destinationZones);
  return { target: agilityTarget(ag), modifier: 1 - destinationZones + extraModifier };
}
export function rushCheck(blizzard = false): Check {
  return { target: blizzard ? 3 : 2, modifier: 0 };
}
export function resolveCheck(check: Check, seed: number) {
  const roll = rollD6(seed);
  return { seed: roll.seed, die: roll.value, success: succeeds(check, roll.value) };
}
