import test from 'node:test';
import assert from 'node:assert/strict';
import {pilot} from '../../lab/world/assets/geometry/pilot.mjs';
import {geographySeed,geographyInventory,geographyKey} from '../../scripts/data-studio/geography-core.mjs';
test('geography preserves the complete pilot and special territories',()=>{const s=geographySeed(pilot);assert.deepEqual([s.regions.length,s.territories.length,s.destinations.length],[12,55,340]);assert.deepEqual(s.territories.filter(t=>!t.region_id).map(t=>t.id),['DC']);assert.equal(s.territories.filter(t=>!t.reference_name).length,4);assert.deepEqual(s.destinations.map(d=>d.id),pilot.destinations.map(d=>d.id));});
test('inventory rejects partial migrations',()=>{assert.equal(geographyInventory([]),'absent');assert.equal(geographyInventory(['regions']),'partial');assert.equal(geographyInventory(['regions','territories','destinations']),'complete');});
test('geography keys preserve immutable identity in translation format',()=>assert.equal(geographyKey('destinations','BB-D0001'),'destinations.bb_d0001.name'));
