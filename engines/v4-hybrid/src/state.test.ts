import { test } from "node:test";
import { strict as assert } from "node:assert";
import { assertState, nextRandom, rollD6, onPitch, type MatchState } from "./state.js";

const state: MatchState = {
  width: 26, height: 15, half: 1, activeSide: 0,
  turns: [1, 0], score: [0, 0], rerolls: [2, 2],
  players: [{ id: "a", side: 0, position: { x: 5, y: 7 },
    posture: "standing", ma: 6, st: 3, ag: 3, av: 8, skills: [], used: false }],
  ball: { kind: "carried", playerId: "a" }
};
test("valid autonomous state and pitch boundaries", () => {
  assert.doesNotThrow(() => assertState(state));
  assert.equal(onPitch(state, { x: 25, y: 14 }), true);
  assert.equal(onPitch(state, { x: 26, y: 14 }), false);
  assert.equal(onPitch(state, { x: 1.5, y: 0 }), false);
});
test("reject duplicate ids and occupied squares", () => {
  const p = state.players[0]!;
  assert.throws(() => assertState({ ...state, players: [p, p] }), /duplicate/);
  assert.throws(() => assertState({ ...state, players: [p, { ...p, id: "b" }] }), /occupied/);
});
test("reject invalid ball and turn", () => {
  assert.throws(() => assertState({ ...state, ball: { kind: "carried", playerId: "missing" } }), /carrier/);
  assert.throws(() => assertState({ ...state, ball: { kind: "loose", position: { x: -1, y: 0 } } }), /ball outside/);
  assert.throws(() => assertState({ ...state, turns: [9, 0] }), /turn/);
});
test("explicit RNG is deterministic and independent", () => {
  assert.deepEqual(nextRandom(1), { seed: 270369, value: 270369 });
  let a = 123, b = 123;
  for (let i = 0; i < 1000; i++) {
    const x = rollD6(a), y = rollD6(b);
    assert.deepEqual(x, y);
    assert.ok(x.value >= 1 && x.value <= 6);
    a = x.seed; b = y.seed;
  }
  assert.throws(() => nextRandom(0), /seed/);
});
