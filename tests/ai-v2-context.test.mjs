import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeContext, scoringHorizon } from '../dist/ai/v2/context.js';

const view = (ball, players = []) => ({
  side: 0, ball, players, attackX: 25, blocked: false, turnover: false,
  bonus: false, activation: null, used: [],
  match: { half: 1, turns: [7, 6], score: [0, 1], turnsPerHalf: 8 }
});
test('V2 distinguishes possession and unknown carrier', () => {
  assert.equal(analyzeContext(view({kind:'loose',cell:10})).possession,'loose');
  assert.equal(analyzeContext(view({kind:'held',player:9})).possession,'other');
  assert.equal(analyzeContext(view({kind:'held',player:9},[{id:9,side:1,cell:10}])).possession,'enemy');
  assert.equal(analyzeContext(view({kind:'held',player:9},[{id:9,side:0,cell:10}])).possession,'own');
});
test('V2 preserves current turn in scoring horizon', () => {
  const c = analyzeContext(view({kind:'loose',cell:10}));
  assert.equal(c.turnsRemaining,2);
  assert.equal(c.scoreMargin,-1);
  assert.equal(scoringHorizon(12,6,6),2);
  assert.equal(scoringHorizon(12,2,6),3);
  assert.equal(scoringHorizon(1,0,0),null);
  assert.equal(scoringHorizon(0,0,0),0);
});
test('V2 does not invent missing match context', () => {
  const c = analyzeContext({...view({kind:'loose',cell:10}),match:undefined});
  assert.equal(c.turnsRemaining,null);
  assert.equal(c.scoreMargin,null);
});
