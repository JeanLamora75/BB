import { test } from "node:test";
import { strict as assert } from "node:assert";
import { agilityTarget, dodgeCheck, pickupCheck, rushCheck, probability, succeeds, resolveCheck } from "./dice.js";
test("ordinary BB2016 agility checks", () => {
  assert.equal(agilityTarget(3), 4);
  assert.equal(probability(dodgeCheck(3, 0)), 4/6);
  assert.equal(probability(dodgeCheck(3, 1)), 3/6);
  assert.equal(probability(pickupCheck(4, 0)), 5/6);
  assert.equal(probability(pickupCheck(3, 2)), 2/6);
});
test("natural one and six and weather", () => {
  assert.equal(succeeds({ target: 2, modifier: 10 }, 1), false);
  assert.equal(succeeds({ target: 6, modifier: -10 }, 6), true);
  assert.equal(probability(rushCheck()), 5/6);
  assert.equal(probability(rushCheck(true)), 4/6);
});
test("same check for actual and projected dice", () => {
  const c = dodgeCheck(3, 1);
  for (let seed = 1; seed <= 100; seed++) {
    const r = resolveCheck(c, seed);
    assert.equal(r.success, succeeds(c, r.die));
    assert.deepEqual(r, resolveCheck(c, seed));
  }
});
