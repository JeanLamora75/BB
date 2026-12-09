import { test } from 'node:test';
import assert from 'node:assert/strict';
import { surfacePath, regionCandidates } from '../lab/world/renderer.mjs';

test('diagnostic renderer preserves exact ring coordinates and holes', () => {
  const surface = { rings: [[{ x: 1.25, y: 2 }, { x: 7, y: 2 }, { x: 7, y: 8 }], [{ x: 3, y: 3 }, { x: 4, y: 3 }, { x: 4, y: 4 }]] };
  assert.equal(surfacePath(surface), 'M 1.25,2 L 7,2 L 7,8 Z M 3,3 L 4,3 L 4,4 Z');
});
test('region candidates keep the coordinates, categories and access from the two sources', () => {
  const d = Object.freeze({ id: 'D1', x: 10.5, y: 20, category: 'P' });
  const repository = { getDestinationsForRegion: id => id === 'R01' ? [d] : [] };
  const navigation = { getDestinationsForRegion: () => [{ destinationId: 'D1', access: 'locked' }] };
  assert.deepEqual(regionCandidates(repository, navigation, 'R01'), [{ id: 'D1', regionId: 'R01', x: 10.5, y: 20, category: 'P', access: 'locked', radius: 22 }]);
  assert.deepEqual(regionCandidates(repository, navigation, 'R02'), []);
});
