import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPilotSources } from '../scripts/world/runtime/read-pilot.mjs';
import { WorldRepository, containsPoint } from '../dist/world/repository.js';

test('loads the five pinned pilot sources and indexes their certified contents', () => {
  const input = readPilotSources(), r = new WorldRepository(input);
  assert.equal(input.territories.length, 55); assert.equal(input.surfaces.length, 222);
  assert.equal(r.getRegions().length, 12); assert.equal(r.getDestinations().length, 50);
  assert.deepEqual(r.getRegions().map(v => v.surfaceIds.length), [30, 7, 6, 12, 27, 12, 10, 31, 16, 26, 35, 10]);
  assert.deepEqual(r.getRegions().map(v => r.getDestinationsForRegion(v.regionId).length), [6, 7, 0, 2, 9, 6, 0, 7, 0, 7, 3, 3]);
  assert.ok(r.getRegions().every(v => v.viewBounds === null && v.assetIds.length === 0));
  assert.equal(r.getRegionForTerritory('DC'), undefined);
  for (const id of ['IND-01', 'IND-02', 'IND-03', 'IND-04']) assert.equal(r.getTerritory(id).name, null);
  assert.deepEqual(['M', 'V', 'P', 'L'].map(c => r.getDestinations().filter(d => d.category === c).length), [8, 15, 20, 7]);
  for (const d of r.getDestinations()) {
    assert.deepEqual(input.surfaces.filter(s => containsPoint(s, d)).map(s => s.id), [d.surfaceId]);
  }
});
