import { test } from "node:test";
import { strict as assert } from "node:assert";
import { beginTurn, beginActivation } from "./activation.js";
import { prepareMove } from "./move-checks.js";
import { stepWithoutRoll } from "./movement.js";
import type { MatchState, Player } from "./state.js";
const p: Player = { id: "a", side: 0, position: { x: 5, y: 7 }, posture: "standing",
  ma: 6, st: 3, ag: 3, av: 8, skills: [], used: false };
const s: MatchState = { width: 26, height: 15, half: 1, activeSide: 0,
  turns: [0,0], score: [0,0], rerolls: [2,2], players: [p],
  ball: { kind: "loose", position: { x: 10, y: 7 } } };
test("safe step shares legality and preserves original state", () => {
  const t = beginActivation(beginTurn(s), "a", "move");
  const next = stepWithoutRoll(t, { x: 6, y: 7 });
  assert.equal(next.activation?.movementSpent, 1);
  assert.deepEqual(next.match.players[0]?.position, { x: 6, y: 7 });
  assert.deepEqual(t.match.players[0]?.position, { x: 5, y: 7 });
  assert.throws(() => stepWithoutRoll(t, { x: 7, y: 7 }), /adjacent/);
});
test("native ordinary order: rush, dodge, pickup", () => {
  const enemy: Player = { ...p, id: "b", side: 1, position: { x: 5, y: 8 } };
  const t = beginActivation(beginTurn({ ...s, players: [p, enemy],
    ball: { kind: "loose", position: { x: 6, y: 7 } } }), "a", "move");
  const spent = { ...t, activation: { ...t.activation!, movementSpent: 6 } };
  assert.deepEqual(prepareMove(spent, { x: 6, y: 7 }).map(c => c.kind),
    ["rush", "dodge", "pickup"]);
  assert.throws(() => stepWithoutRoll(spent, { x: 6, y: 7 }), /rush/);
  assert.throws(() => prepareMove({ ...spent, activation: { ...spent.activation, movementSpent: 8 } },
    { x: 6, y: 7 }), /exhausted/);
});
