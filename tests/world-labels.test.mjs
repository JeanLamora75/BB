import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MapCamera } from '../dist/world/camera.js';
import { buildClusters, projectCandidates } from '../dist/world/density.js';
import { containsPoint } from '../dist/world/repository.js';
import { labelEligible, layoutLabels, territoryAnchor, markerFocusKey, backFocusKey, markerText } from '../lab/world/labels.mjs';

const camera = new MapCamera({ x: 0, y: 0, width: 400, height: 400 }, { width: 400, height: 400 }, 'region');
const candidate = (id, x, category = 'M', access = 'accessible') => ({ id, regionId: 'R01', x, y: 200, category, access, radius: 22 });
const items = values => buildClusters(projectCandidates(values, camera));
const name = id => id;
const measure = () => ({ width: 90, height: 16 });
const rect = (x, y, w, h) => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];

test('progressive labels preserve focus and selection independently of zoom', () => {
  assert.equal(labelEligible('M', 1), true); assert.equal(labelEligible('V', 1), false);
  assert.equal(labelEligible('V', 1.5), true); assert.equal(labelEligible('P', 2.49), false);
  assert.equal(labelEligible('L', 2.5), true); assert.equal(labelEligible('P', 1, true), true);
});
test('label collision priority follows selection, focus and category without deleting markers', () => {
  const values = items([candidate('a', 100), candidate('b', 160, 'V'), candidate('c', 220, 'P')]);
  const layout = (selected, focused) => layoutLabels(values, [], name, measure, { width: 400, height: 400 }, 3, selected, focused);
  assert.deepEqual(layout(null, null).map(l => l.id), ['a', 'c']);
  assert.equal(layout('b', 'c')[0].id, 'b'); assert.equal(layout(null, 'c')[0].id, 'c');
  assert.equal(values.length, 3);
});
test('labels avoid edges, other markers and accepted names; territory names have lower priority', () => {
  const values = items([candidate('a', 100), candidate('b', 160, 'V')]);
  const territory = [{ id: 'CA', name: 'Californie', anchor: { x: 100, y: 163 } }, { id: 'NV', name: 'Nevada', anchor: { x: 300, y: 80 } }, { id: 'OR', name: 'Oregon', anchor: { x: 1, y: 5 } }];
  const labels = layoutLabels(values, territory, name, measure, { width: 400, height: 400 }, 1);
  assert.deepEqual(labels.map(l => l.id), ['a', 'NV']);
  assert.equal(layoutLabels(values, [{ id: 'CA', name: 'California', anchor: { x: 100, y: 200 } }], name, measure, { width: 400, height: 400 }, 1).some(l => l.id === 'CA'), false);
});
test('territory anchor is inside a real surface, including holes and detached islands', () => {
  const main = { id: 's1', territoryId: 'T', rings: [rect(0,0,100,100), rect(20,20,60,60)] };
  const island = { id: 's2', territoryId: 'T', rings: [rect(200,200,5,5)] };
  const p = territoryAnchor([island, main]); assert.ok(containsPoint(main, p));
  assert.deepEqual(territoryAnchor([main, island]), p); assert.equal(territoryAnchor([]), null);
});
test('group focus falls back to a surviving member and then to a panel destination', () => {
  const old = items([candidate('a', 100), candidate('b', 120)])[0];
  assert.equal(markerFocusKey(old, [old]), `item:${old.id}`);
  const split = items([candidate('a', 100), candidate('b', 200)]);
  assert.equal(markerFocusKey(old, split), 'item:a');
  assert.equal(markerFocusKey(old, []), 'destination:a');
  assert.equal(markerFocusKey(null, []), null);
});
test('back focus restores previous region, destination or opponent', () => {
  assert.equal(backFocusKey({ kind: 'region', regionId: 'R01' }), 'region:R01');
  assert.equal(backFocusKey({ kind: 'destination', destinationId: 'a' }), 'destination:a');
  assert.equal(backFocusKey({ kind: 'challenge', challenge: { opponentId: 't' } }), 'team:t');
  assert.equal(backFocusKey({ kind: 'world' }), null);
});
test('mixed and locked group labels are textual rather than color-only', () => {
  const mixed = items([candidate('a', 100), candidate('b', 120, 'L', 'locked')])[0];
  assert.equal(markerText(mixed, name).visible, '1/2');
  assert.match(markerText(mixed, name).accessible, /1 accessible.*1 verrouillée/);
  const locked = items([candidate('a', 100, 'M', 'locked')])[0];
  assert.match(markerText(locked, name).accessible, /a.*verrouillée/);
  assert.equal(markerText(locked, name).visible, '🔒');
});
