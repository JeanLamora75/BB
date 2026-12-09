import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MapCamera } from '../dist/world/camera.js';
import { getVisibleCandidates, projectCandidates, detectCollisions, buildClusters, resolveCluster, resolveLabels, getDensityDiagnostics } from '../dist/world/density.js';

const candidate = (id, x, y = 200, extra = {}) => ({ id, regionId: 'R01', x, y, category: 'V', access: 'accessible', radius: 22, ...extra });
const cam = (zoom = 1) => new MapCamera({ x: 0, y: 0, width: 400, height: 400 }, { width: 400, height: 400 }, 'region', { x: 200, y: 200 }, zoom);
const build = (values, previous = []) => buildClusters(projectCandidates(values, cam()), previous);
const ids = items => items.map(v => v.memberIds);

test('filters by region and visible screen plus margin without altering coordinates', () => {
  const a = candidate('a', 200), b = candidate('b', 200, 200, { regionId: 'R02' }), c = candidate('c', 310), d = candidate('d', 350);
  assert.deepEqual(getVisibleCandidates([a, b, c, d], 'R01', cam(2), 5).map(v => v.id), ['a', 'c']);
  const p = projectCandidates([a], cam(2))[0]; assert.deepEqual(p.screen, { x: 200, y: 200 }); assert.equal(a.x, 200);
});
test('circular collision thresholds 48/56 and larger measured targets', () => {
  const pair = (d, radius = 22) => projectCandidates([candidate('a', 100, 200, { radius }), candidate('b', 100 + d, 200, { radius })], cam());
  assert.equal(detectCollisions(pair(47.99)).length, 1); assert.equal(detectCollisions(pair(48)).length, 0);
  assert.equal(detectCollisions(pair(56), [['a', 'b']]).length, 1); assert.equal(detectCollisions(pair(56.01), [['a', 'b']]).length, 0);
  assert.equal(detectCollisions(pair(60, 30)).length, 1);
});
test('deterministic transitive groups, exact counts, access states and member anchor', () => {
  const a = candidate('a', 100), b = candidate('b', 140, 200, { access: 'locked' }), c = candidate('c', 180);
  const items = build([c, a, b]); assert.deepEqual(items, build([a, b, c]));
  assert.equal(items.length, 1); const g = items[0]; assert.deepEqual(g.memberIds, ['a', 'b', 'c']);
  assert.equal(g.count, 3); assert.equal(g.accessibleCount, 2); assert.equal(g.access, 'mixed');
  assert.deepEqual(g.anchor, { x: 140, y: 200 }); assert.deepEqual(g.bounds, { x: 100, y: 200, width: 80, height: 0 });
  assert.equal(build([candidate('d', 100, 200, { access: 'locked' })])[0].access, 'locked');
});
test('hysteresis retains groups through 56 and releases beyond it', () => {
  const first = build([candidate('a', 100), candidate('b', 145)]);
  const mid = [candidate('a', 100), candidate('b', 152)];
  assert.equal(build(mid).length, 2); assert.equal(build(mid, ids(first)).length, 1);
  assert.equal(build([candidate('a', 100), candidate('b', 157)], ids(first)).length, 2);
});
test('rechecks group versus single collision caused by a larger group target', () => {
  const items = buildClusters(projectCandidates([candidate('a', 100), candidate('b', 120), candidate('c', 49)], cam()), [], 32);
  assert.deepEqual(ids(items), [['a', 'b', 'c']]);
  assert.equal(getDensityDiagnostics(items).residualCollisions, 0);
});
test('mixed regions and duplicate candidates are rejected, invalid targets fail', () => {
  assert.throws(() => build([candidate('a', 100), candidate('b', 100, 200, { regionId: 'R02' })]), /region/);
  assert.throws(() => build([candidate('a', 100), candidate('a', 150)]), /duplicate/i);
  assert.throws(() => build([candidate('a', 100, 200, { radius: 20 })]), /radius/);
});
test('offers one useful zoom or an immediate list with every member and access state', () => {
  const values = [candidate('a', 190), candidate('b', 210, 200, { access: 'locked' })];
  const g = build(values)[0]; const r = resolveCluster(g, values, cam());
  assert.equal(r.kind, 'zoom'); assert.ok(r.camera.zoom > 1); assert.deepEqual(r.members.map(v => v.id), ['a', 'b']);
  assert.equal(r.members[1].access, 'locked');
  const projected = projectCandidates(getVisibleCandidates(values, 'R01', r.camera), r.camera);
  assert.equal(buildClusters(projected).length, 2);
});
test('Jamestown and Fort Adams remain available as a list at insufficient maximum zoom', () => {
  const values = [candidate('BB-D0043', 1258, 272, { regionId: 'R10' }), candidate('BB-D0044', 1258.5, 276, { regionId: 'R10' })];
  const c = new MapCamera({ x: 950, y: 100, width: 450, height: 350 }, { width: 360, height: 640 }, 'region', { x: 1258, y: 274 }, 6);
  const items = buildClusters(projectCandidates(values, c)); assert.equal(items.length, 1);
  const r = resolveCluster(items[0], values, c); assert.equal(r.kind, 'list'); assert.deepEqual(r.members.map(v => v.id), ['BB-D0043', 'BB-D0044']);
  assert.deepEqual(values.map(v => [v.x,v.y]), [[1258,272],[1258.5,276]]);
});
test('labels use selected, focus, M, V, P/L and stable ID priority without removing targets', () => {
  const values = [candidate('a', 50, 200, { category: 'M' }), candidate('b', 150, 200), candidate('c', 250, 200, { category: 'P' })];
  const items = build(values); const rect = { x: 50, y: 100, width: 80, height: 18 };
  const labels = values.map(v => ({ id: v.id, rect }));
  assert.deepEqual(resolveLabels(items, labels), ['a']);
  assert.deepEqual(resolveLabels(items, labels, 'c', 'b'), ['c']);
  assert.deepEqual(resolveLabels(items, labels, null, 'b'), ['b']);
  assert.equal(getDensityDiagnostics(items).destinationCount, 3);
});
test('labels avoid other interactive targets and viewport overflow; empty region is valid', () => {
  const items = build([candidate('a', 100), candidate('b', 200)]);
  assert.deepEqual(resolveLabels(items, [{ id: 'a', rect: { x: 195, y: 190, width: 20, height: 20 } }]), []);
  assert.deepEqual(resolveLabels(items, [{ id: 'a', rect: { x: -1, y: 0, width: 20, height: 20 } }], null, null, { width: 400, height: 400 }), []);
  assert.deepEqual(build([]), []); assert.equal(getDensityDiagnostics([]).destinationCount, 0);
});
