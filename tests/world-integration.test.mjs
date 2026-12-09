import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPilotSources } from '../scripts/world/runtime/read-pilot.mjs';
import { WorldRepository } from '../dist/world/repository.js';
import { Navigation } from '../dist/world/navigation.js';
import { createPilotScenario } from '../dist/world/simulation.js';
import { getVisibleCandidates, projectCandidates, buildClusters, resolveCluster, getDensityDiagnostics } from '../dist/world/density.js';

const viewports = [{ width: 360, height: 640 }, { width: 1280, height: 720 }];
const scenarios = [['S01', 1, 6, 6], ['S03', 6, 30, 30], ['S05', 12, 50, 50], ['S07', 1, 5, 5], ['S09', 1, 6, 5]];
const ok = result => { assert.equal(result.ok, true); return result.state; };
function candidates(repository, navigation, regionId) {
  const states = new Map(navigation.getDestinationsForRegion().map(d => [d.destinationId, d]));
  return repository.getDestinationsForRegion(regionId).map(d => ({ id: d.id, regionId, x: d.x, y: d.y, category: d.category, access: states.get(d.id).access, radius: 22 }));
}
function groups(values, camera, regionId) {
  return buildClusters(projectCandidates(getVisibleCandidates(values, regionId, camera), camera));
}

test('all five scenarios use the real pilot corpus at both reference viewports', () => {
  const repository = new WorldRepository(readPilotSources());
  const before = JSON.stringify(repository.getDestinations());
  for (const viewport of viewports) for (const [id, open, destinations, challenges] of scenarios) {
    const n = new Navigation(repository, createPilotScenario(repository, id), viewport);
    assert.equal(n.getRegions().length, 12);
    assert.equal(n.getRegions().filter(r => r.access === 'accessible').length, open);
    assert.deepEqual(n.getDestinationsForRegion(), []);
    const world = n.getState().camera;
    let consulted = 0, challenged = 0;
    for (const r of n.getRegions()) {
      const entered = n.selectRegion(r.regionId);
      if (r.access === 'locked') {
        assert.equal(entered.ok, false); assert.equal(entered.reason, 'region-locked'); continue;
      }
      const camera = ok(entered).camera;
      const values = candidates(repository, n, r.regionId), items = groups(values, camera, r.regionId);
      assert.deepEqual(items.flatMap(g => g.memberIds).sort(), values.map(d => d.id).sort());
      assert.equal(getDensityDiagnostics(items).residualCollisions, 0);
      for (const item of items) for (const member of item.members) {
        const selected = n.selectDestination(member.id);
        if (member.access === 'locked') {
          assert.equal(selected.ok, false); assert.equal(selected.reason, 'destination-locked'); continue;
        }
        assert.equal(ok(selected).view.kind, 'destination'); consulted++;
        const d = n.getDestination();
        if (d.teams.length === 0) {
          assert.equal(n.selectOpponent('missing').reason, 'no-teams');
        } else {
          assert.equal(n.selectOpponent('missing').reason, 'invalid-opponent');
          assert.equal(ok(n.selectOpponent(d.teams[0].id)).view.challenge.kind, 'simulated'); challenged++;
          assert.equal(ok(n.back()).view.kind, 'destination');
        }
        assert.equal(ok(n.back()).camera, camera);
      }
      assert.equal(ok(n.back()).camera, world);
    }
    assert.equal(consulted, destinations); assert.equal(challenged, challenges);
  }
  assert.equal(JSON.stringify(repository.getDestinations()), before);
});

test('real R10 critical pair is resolvable with the list or a compatible targeted camera', () => {
  const repository = new WorldRepository(readPilotSources());
  for (const viewport of viewports) {
    const n = new Navigation(repository, createPilotScenario(repository, 'S05'), viewport);
    ok(n.selectRegion('R10'));
    const before = n.getState().camera, values = candidates(repository, n, 'R10');
    const g = groups(values, before, 'R10').find(v => v.memberIds.includes('BB-D0043'));
    assert.ok(g.memberIds.includes('BB-D0044'));
    const resolution = resolveCluster(g, values, before);
    assert.equal(resolution.kind, viewport.width === 360 ? 'list' : 'zoom');
    if (resolution.kind === 'zoom') {
      ok(n.applyRegionCamera(resolution.camera));
      assert.equal(n.getState().camera, resolution.camera);
    }
    const retained = n.getState().camera;
    for (const id of ['BB-D0043', 'BB-D0044']) {
      assert.ok(resolution.members.some(m => m.id === id));
      assert.equal(ok(n.selectDestination(id)).view.destinationId, id);
      assert.equal(ok(n.back()).camera, retained);
    }
  }
});
