import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MapCamera } from '../dist/world/camera.js';

const world = { x: 0, y: 0, width: 1448, height: 1086 };
const region = { x: 100, y: 200, width: 500, height: 400 };
const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);
const nearPoint = (a, b) => { near(a.x, b.x); near(a.y, b.y); };

test('world fits completely and centers at mobile width', () => {
  const c = new MapCamera(world, { width: 360, height: 640 }, 'world');
  nearPoint(c.worldToScreen({ x: 0, y: 0 }), { x: 0, y: 185 });
  nearPoint(c.worldToScreen({ x: 1448, y: 1086 }), { x: 360, y: 455 });
});
test('nonzero region origin and inverse matrix round trip', () => {
  const c = new MapCamera(region, { width: 800, height: 600 }, 'region');
  const p = { x: 321.12345, y: 456.78901 };
  nearPoint(c.screenToWorld(c.worldToScreen(p)), p);
  const m = c.getMatrix(), inv = c.getInverseMatrix();
  near(m.a * inv.a, 1); near(m.a * inv.e + m.e, 0); near(m.d * inv.f + m.f, 0);
});
test('zoom anchors an unconstrained screen point', () => {
  const c = new MapCamera(region, { width: 500, height: 400 }, 'region').zoomAt({ x: 250, y: 200 }, 2);
  const anchor = { x: 180, y: 140 };
  nearPoint(c.zoomAt(anchor, 1.5).worldToScreen(c.screenToWorld(anchor)), anchor);
});
test('world and region zoom limits and immutable camera', () => {
  const c = new MapCamera(world, { width: 1448, height: 1086 }, 'world');
  assert.equal(c.zoomAt({ x: 724, y: 543 }, 100).zoom, 3);
  assert.equal(c.zoomAt({ x: 724, y: 543 }, 0.1).zoom, 1);
  assert.equal(c.zoom, 1);
  assert.equal(new MapCamera(region, { width: 500, height: 400 }, 'region').zoomAt({ x: 250, y: 200 }, 100).zoom, 6);
});
test('pan clamps on both axes with a nonzero region origin', () => {
  const c = new MapCamera(region, { width: 500, height: 400 }, 'region').zoomAt({ x: 250, y: 200 }, 2);
  nearPoint(c.pan({ x: 1e6, y: 1e6 }).worldToScreen({ x: 100, y: 200 }), { x: 0, y: 0 });
  nearPoint(c.pan({ x: -1e6, y: -1e6 }).worldToScreen({ x: 600, y: 600 }), { x: 500, y: 400 });
});
test('resize preserves relative zoom and center when bounds permit', () => {
  const c = new MapCamera(region, { width: 500, height: 400 }, 'region').zoomAt({ x: 250, y: 200 }, 3).pan({ x: 30, y: -25 });
  const r = c.resize({ width: 800, height: 600 });
  assert.equal(r.zoom, c.zoom); nearPoint(r.center, c.center);
  assert.equal(r.recenter().zoom, 1);
});
test('visible bounds describe the actual viewport in master units', () => {
  const c = new MapCamera(region, { width: 500, height: 400 }, 'region').zoomAt({ x: 250, y: 200 }, 2);
  const b = c.getVisibleBounds(); near(b.width, 250); near(b.height, 200); near(b.x, 225); near(b.y, 300);
});
test('1000 successive round trips preserve master coordinates', () => {
  const c = new MapCamera(region, { width: 361, height: 647 }, 'region').zoomAt({ x: 180, y: 300 }, 3.17);
  const p = { x: 321.123456789, y: 456.987654321 };
  let q = p; for (let i = 0; i < 1000; i++) q = c.screenToWorld(c.worldToScreen(q));
  near(q.x, p.x, 0.001); near(q.y, p.y, 0.001);
});
test('invalid geometry, viewport and gesture values are rejected', () => {
  const v = { width: 360, height: 640 };
  assert.throws(() => new MapCamera({ ...world, width: 0 }, v, 'world'), RangeError);
  assert.throws(() => new MapCamera(world, { ...v, height: Infinity }, 'world'), RangeError);
  const c = new MapCamera(world, v, 'world');
  assert.throws(() => c.zoomAt({ x: 0, y: 0 }, 0), RangeError);
  assert.throws(() => c.pan({ x: NaN, y: 0 }), RangeError);
});
test('input bounds and viewport are snapshotted without modifying sources', () => {
  const b = { ...region }, v = { width: 500, height: 400 };
  const c = new MapCamera(b, v, 'region');
  const before = c.getMatrix(); b.x = 0; v.width = 100;
  assert.deepEqual(c.getMatrix(), before);
});
