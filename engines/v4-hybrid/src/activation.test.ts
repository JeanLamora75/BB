import { test } from "node:test";
import { strict as assert } from "node:assert";
import { beginTurn, beginActivation, finishActivation } from "./activation.js";
import type { MatchState, Player } from "./state.js";
const player = (id: string, side: 0 | 1, x: number): Player => ({
  id, side, position: { x, y: 7 }, posture: "standing",
  ma: 6, st: 3, ag: 3, av: 8, skills: [], used: true
});
const initial: MatchState = {
  width: 26, height: 15, half: 1, activeSide: 0,
  turns: [0, 0], score: [0, 0], rerolls: [2, 2],
  players: [player("a", 0, 5), player("b", 0, 6), player("c", 1, 7)],
  ball: { kind: "loose", position: { x: 8, y: 7 } }
};
test("turn resets only active team and increments its counter", () => {
  const t = beginTurn(initial);
  assert.deepEqual(t.match.turns, [1, 0]);
  assert.deepEqual(t.match.players.map(p => p.used), [false, false, true]);
  assert.deepEqual(initial.turns, [0, 0]);
  assert.throws(() => beginTurn({ ...initial, turns: [8, 0] }), /remaining/);
});
test("activation is exclusive and player cannot activate twice", () => {
  const t = beginTurn(initial);
  assert.throws(() => beginActivation(t, "c", "move"), /ineligible/);
  const a = beginActivation(t, "a", "move");
  assert.throws(() => beginActivation(a, "b", "move"), /progress/);
  const done = finishActivation(a);
  assert.equal(done.activation, null);
  assert.throws(() => beginActivation(done, "a", "move"), /ineligible/);
  assert.throws(() => finishActivation(done), /no active/);
});
test("team action is consumed once without mutating original state", () => {
  for (const kind of ["blitz", "pass", "handoff", "foul"] as const) {
    const t = beginTurn(initial);
    const done = finishActivation(beginActivation(t, "a", kind));
    assert.equal(t.resources[kind], true);
    assert.equal(done.resources[kind], false);
    assert.throws(() => beginActivation(done, "b", kind), /already used/);
  }
});
