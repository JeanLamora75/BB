import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WorldRepository, containsPoint } from '../dist/world/repository.js';

function fixture() {
  const territories = Array.from({ length: 54 }, (_, i) => ({ id: `T${i}`, name: `Territory ${i}`, surfaceIds: [] }));
  territories.push({ id: 'DC', name: 'DC', surfaceIds: [] });
  const surfaces = Array.from({ length: 222 }, (_, i) => {
    const t = territories[i % 54], id = `S${i}`, x = (i % 20) * 50, y = Math.floor(i / 20) * 50;
    t.surfaceIds.push(id);
    return { id, territoryId: t.id, rings: [[{ x, y }, { x: x + 40, y }, { x: x + 40, y: y + 40 }, { x, y: y + 40 }]] };
  });
  const regions = Array.from({ length: 12 }, (_, i) => ({ regionId: `R${String(i + 1).padStart(2, '0')}`, name: `Region ${i}`, territoryIds: territories.slice(0, 54).filter((_, j) => j % 12 === i).map(t => t.id), viewBounds: null, assetIds: [] }));
  const destinations = Array.from({ length: 50 }, (_, i) => ({ id: `D${i}`, americanName: `City ${i}`, bbName: '', category: 'M', territoryId: surfaces[i].territoryId, surfaceId: surfaces[i].id, x: (i % 20) * 50 + 10, y: Math.floor(i / 20) * 50 + 10 }));
  return { territories, surfaces, regions, destinations };
}
const reject = (mutate, pattern) => { const f = fixture(); mutate(f); assert.throws(() => new WorldRepository(f), pattern); };

test('indexes all pilot data and derives regions without altering coordinates', () => {
  const f = fixture(), r = new WorldRepository(f);
  assert.equal(r.getRegions().length, 12); assert.equal(r.getDestinations().length, 50);
  assert.equal(r.getDestination('D0').regionId, 'R01'); assert.equal(r.getDestination('D0').x, 10);
  assert.equal(r.getRegionForTerritory('T0').regionId, 'R01'); assert.equal(r.getSurface('S0').territoryId, 'T0');
  assert.equal(r.getTerritory('DC').surfaceIds.length, 0); assert.equal(r.getRegionForTerritory('DC'), undefined);
  assert.equal(r.getDestinationsForRegion('R01').length, 5);
  assert.equal(r.getRegion('R01').viewBounds, null); assert.ok(r.getRegion('R01').geometryBounds.width > 0);
});
test('preserves empty regions and accepts a separately approved view bounds', () => {
  const f = fixture(); f.destinations = []; f.regions[0].viewBounds = { x: -10, y: -5, width: 1000, height: 900 };
  const r = new WorldRepository(f); assert.deepEqual(r.getDestinationsForRegion('R01'), []);
  assert.deepEqual(r.getRegion('R01').viewBounds, f.regions[0].viewBounds);
});
test('snapshot is deeply read-only', () => {
  const f = fixture(), r = new WorldRepository(f); f.surfaces[0].rings[0][0].x = 999; f.destinations[0].x = 999;
  assert.equal(r.getSurface('S0').rings[0][0].x, 0); assert.equal(r.getDestination('D0').x, 10);
  assert.throws(() => { r.getSurface('S0').rings[0][0].x = 5; }, TypeError);
  assert.throws(() => r.getRegions().push({}), TypeError);
});
test('even-odd membership rejects holes, boundaries and exterior', () => {
  const s = fixture().surfaces[0]; s.rings.push([{ x: 15, y: 15 }, { x: 25, y: 15 }, { x: 25, y: 25 }, { x: 15, y: 25 }]);
  assert.equal(containsPoint(s, { x: 10, y: 10 }), true); assert.equal(containsPoint(s, { x: 20, y: 20 }), false);
  assert.equal(containsPoint(s, { x: 0, y: 20 }), false); assert.equal(containsPoint(s, { x: 45, y: 20 }), false);
});
test('rejects duplicate IDs and missing surfaces', () => {
  reject(f => { f.surfaces[1].id = f.surfaces[0].id; }, /duplicate ID/);
  reject(f => { f.surfaces.pop(); }, /222 surfaces/);
  reject(f => { f.destinations[1].id = f.destinations[0].id; }, /duplicate ID/);
});
test('rejects territorial and regional inconsistencies', () => {
  reject(f => { f.surfaces[0].territoryId = 'T1'; }, /surface assignment/);
  reject(f => { f.regions[1].territoryIds.push('T0'); }, /regional assignment/);
  reject(f => { f.regions[1].territoryIds.push('DC'); }, /regional assignment/);
  reject(f => { f.regions[0].territoryIds.shift(); }, /regional coverage/);
});
test('rejects invalid destination coordinates, names and assignments', () => {
  reject(f => { f.destinations[0].x = 45; }, /invalid position/);
  reject(f => { f.destinations[0].x = NaN; }, /invalid position/);
  reject(f => { f.destinations[0].territoryId = 'T1'; }, /invalid position/);
  reject(f => { f.destinations[0].bbName = 'New name'; }, /invalid destination/);
  reject(f => { f.destinations[0].category = 'X'; }, /invalid destination/);
  reject(f => { f.destinations.push({ ...f.destinations[0], id: 'D50' }); }, /duplicate destination position/);
});

test('preserves unnamed autonomies without inventing territorial names', () => {
  const f = fixture(), t = f.territories[53];
  t.id = 'IND-01'; t.name = null;
  for (const s of f.surfaces) if (s.territoryId === 'T53') s.territoryId = t.id;
  for (const r of f.regions) r.territoryIds = r.territoryIds.map(id => id === 'T53' ? t.id : id);
  assert.equal(new WorldRepository(f).getTerritory('IND-01').name, null);
  reject(f => { f.territories[0].name = null; }, /invalid territory/);
});
