import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MapGesture, bindMapInteraction, wheelFactor } from '../lab/world/interaction.mjs';

const sample = (id, x, y = 0, target = 'item:a', type = 'mouse') => ({ id, x, y, target, type });
function fixture() {
  const calls = [];
  const gesture = new MapGesture({ pan: delta => calls.push(['pan', delta]), zoom: (anchor, factor) => calls.push(['zoom', anchor, factor]), select: target => calls.push(['select', target]) });
  return { gesture, calls };
}
test('mouse and touch select only on release below their respective thresholds', () => {
  for (const [type, d] of [['mouse', 4.99], ['touch', 9.99]]) {
    const { gesture: g, calls } = fixture();
    g.down(sample(1, 0, 0, 'item:a', type)); g.move(sample(1, d, 0, 'item:a', type));
    assert.deepEqual(calls, []); g.up(sample(1, d, 0, 'item:a', type));
    assert.deepEqual(calls, [['select', 'item:a']]);
  }
});
test('pan starts at threshold, keeps full initial displacement and cannot select after returning', () => {
  for (const [type, d] of [['mouse', 5], ['touch', 10]]) {
    const { gesture: g, calls } = fixture();
    g.down(sample(1, 0, 0, 'item:a', type)); g.move(sample(1, d, 0, 'item:a', type));
    g.move(sample(1, 0, 0, 'item:a', type)); g.up(sample(1, 0, 0, 'item:a', type));
    assert.deepEqual(calls, [['pan', { x: d, y: 0 }], ['pan', { x: -d, y: 0 }]]);
  }
});
test('release position is checked even without a move event, and target must match', () => {
  const { gesture: g, calls } = fixture();
  g.down(sample(1, 0)); g.up(sample(1, 6));
  g.down(sample(2, 0)); g.up(sample(2, 0, 0, 'item:b'));
  g.down(sample(3, 0, 0, null)); g.up(sample(3, 0));
  assert.deepEqual(calls, [['pan', { x: 6, y: 0 }]]);
});
test('pinch uses previous midpoint, distance ratio and midpoint translation without residual click', () => {
  const { gesture: g, calls } = fixture();
  g.down(sample(1, 0, 0, 'item:a', 'touch')); g.down(sample(2, 20, 0, 'item:b', 'touch'));
  g.move(sample(2, 40, 0, 'item:b', 'touch'));
  assert.deepEqual(calls, [['zoom', { x: 10, y: 0 }, 2], ['pan', { x: 10, y: 0 }]]);
  g.up(sample(2, 40)); g.move(sample(1, 30)); g.up(sample(1, 30));
  assert.equal(calls.length, 2);
  g.down(sample(3, 30)); g.up(sample(3, 30)); assert.deepEqual(calls.at(-1), ['select', 'item:a']);
});
test('third pointer and cancellation block the remaining sequence; fresh gesture works', () => {
  const { gesture: g, calls } = fixture();
  g.down(sample(1, 0)); g.down(sample(2, 20)); g.down(sample(3, 40)); g.up(sample(3, 40));
  g.move(sample(2, 50)); g.up(sample(2, 50)); g.up(sample(1, 0));
  g.down(sample(4, 0)); g.down(sample(5, 20)); g.cancel(4); g.move(sample(5, 50)); g.up(sample(5, 50));
  g.down(sample(6, 0)); g.cancel(); g.up(sample(6, 0));
  assert.deepEqual(calls, []); g.down(sample(7, 0)); g.up(sample(7, 0)); assert.deepEqual(calls, [['select', 'item:a']]);
});
test('coincident pinch pointers never emit non-finite zoom', () => {
  const { gesture: g, calls } = fixture();
  g.down(sample(1, 0)); g.down(sample(2, 0)); g.move(sample(2, 10)); g.move(sample(2, 20));
  assert.ok(calls.filter(c => c[0] === 'zoom').every(c => Number.isFinite(c[2]) && c[2] > 0));
  g.up(sample(2, 20)); g.up(sample(1, 0)); assert.ok(calls.every(c => c[0] !== 'select'));
});
test('wheel normalizes pixels, lines and pages; clamps extreme input', () => {
  assert.equal(wheelFactor(16, 0, 400), wheelFactor(1, 1, 400));
  assert.equal(wheelFactor(400, 0, 400), wheelFactor(1, 2, 400));
  assert.equal(wheelFactor(0, 0, 400), 1); assert.ok(wheelFactor(-100, 0, 400) > 1);
  assert.ok(wheelFactor(1e20, 0, 400) > 0); assert.equal(wheelFactor(NaN, 0, 400), 1);
});
function fakeMap() {
  const listeners = new Map(), capture = new Set();
  const map = { clientHeight: 400, getBoundingClientRect: () => ({ left: 10, top: 20 }),
    addEventListener: (type, cb) => listeners.set(type, cb), removeEventListener: type => listeners.delete(type),
    setPointerCapture: id => capture.add(id), hasPointerCapture: id => capture.has(id), releasePointerCapture: id => capture.delete(id) };
  const emit = (type, options = {}) => {
    const event = { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 30, clientY: 40, detail: 1, deltaY: 0, deltaMode: 0,
      preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; }, ...options };
    listeners.get(type)?.(event); return event;
  };
  return { map, emit, capture, listeners };
}
test('adapter selects exactly once at release, suppresses native pointer click and retains keyboard click', () => {
  const { map, emit, capture } = fakeMap(), calls = [];
  const interaction = bindMapInteraction(map, { hitTest: () => 'item:a', keyboardTarget: () => 'item:a', select: t => calls.push(t), pan() {}, zoom() {}, render() {} });
  emit('pointerdown'); assert.equal(capture.has(1), true); assert.deepEqual(calls, []);
  emit('pointerup'); assert.equal(capture.has(1), false); assert.deepEqual(calls, ['item:a']);
  assert.equal(emit('click').stopped, true); assert.deepEqual(calls, ['item:a']);
  emit('click', { detail: 0, pointerType: '' }); assert.deepEqual(calls, ['item:a', 'item:a']);
  interaction.destroy();
});
test('adapter rejects nonprimary mouse buttons, cancels capture, and wheel is anchored in map CSS pixels', () => {
  const { map, emit, capture, listeners } = fakeMap(), calls = [];
  const interaction = bindMapInteraction(map, { hitTest: () => 'region:R01', keyboardTarget: () => null, select: t => calls.push(['select', t]), pan: p => calls.push(['pan', p]), zoom: (p, f) => calls.push(['zoom', p, f]), render: () => calls.push(['render']) });
  emit('pointerdown', { button: 2 }); emit('pointerup', { button: 2 }); assert.deepEqual(calls, []);
  emit('pointerdown'); emit('pointercancel'); emit('pointerup'); assert.deepEqual(calls, []); assert.equal(capture.size, 0);
  emit('pointerdown'); emit('lostpointercapture'); emit('pointerup'); assert.deepEqual(calls, []);
  emit('pointerdown'); interaction.cancel(); emit('pointerup'); assert.deepEqual(calls, []);
  const wheel = emit('wheel', { deltaY: -120 }); assert.equal(wheel.prevented, true);
  assert.deepEqual(calls[0], ['zoom', { x: 20, y: 20 }, wheelFactor(-120, 0, 400)]); assert.deepEqual(calls[1], ['render']);
  interaction.destroy(); assert.equal(listeners.size, 0);
});
