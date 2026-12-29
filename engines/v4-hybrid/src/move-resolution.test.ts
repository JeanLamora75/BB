import { test } from "node:test";
import { strict as assert } from "node:assert";
import { resolveMoveChecks, type MoveRollState } from "./move-resolution.js";
import type { MoveCheck } from "./move-checks.js";
import { rollD6 } from "./state.js";
const check: MoveCheck = { kind: "dodge", check: { target: 4, modifier: 0 } };
const initial: MoveRollState = { seed: 1, dodge: true, sureFeet: true,
  sureHands: true, teamRerolls: 2, teamRerollUsed: false };
function seedFor(first: boolean, second: boolean): number {
  for (let seed = 1; seed < 10000; seed++) {
    const a = rollD6(seed), b = rollD6(a.seed);
    if ((a.value >= 4) === first && (b.value >= 4) === second) return seed;
  }
  throw new Error("fixture not found");
}
test("skill reroll precedes team and is consumed", () => {
  const r = resolveMoveChecks([check], { ...initial, seed: seedFor(false,true) },
    () => { throw new Error("team policy should not be called"); });
  assert.equal(r.failure, null);
  assert.equal(r.state.dodge, false);
  assert.equal(r.state.teamRerolls, 2);
  assert.deepEqual(r.events.map(e => e.source), ["initial","skill"]);
  assert.equal(initial.dodge, true);
});
test("failed skill reroll cannot be rerolled again", () => {
  const r = resolveMoveChecks([check, check], { ...initial, seed: seedFor(false,false) }, () => true);
  assert.equal(r.failure, "dodge");
  assert.equal(r.events.length, 2);
  assert.equal(r.state.teamRerolls, 2);
});
test("team reroll is consumed only when accepted and available", () => {
  const s = { ...initial, dodge: false, seed: seedFor(false,true) };
  const yes = resolveMoveChecks([check], s, () => true);
  assert.equal(yes.failure, null);
  assert.equal(yes.state.teamRerolls, 1);
  assert.equal(yes.state.teamRerollUsed, true);
  const no = resolveMoveChecks([check], s, () => false);
  assert.equal(no.failure, "dodge");
  assert.equal(no.state.teamRerolls, 2);
  const used = resolveMoveChecks([check], { ...s, teamRerollUsed: true }, () => true);
  assert.equal(used.events.length, 1);
});
