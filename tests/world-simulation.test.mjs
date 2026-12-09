import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WorldSimulation, createPilotScenario } from '../dist/world/simulation.js';

const regions = Array.from({ length: 12 }, (_, i) => ({ regionId: `R${String(i + 1).padStart(2, '0')}` }));
const destinations = [
  { id: 'BB-D0001', regionId: 'R01' }, { id: 'BB-D0002', regionId: 'R01' },
  { id: 'BB-D0003', regionId: 'R02' }, { id: 'BB-D0004', regionId: 'R12' },
];
const repository = {
  getRegions: () => regions, getDestinations: () => destinations,
};
const config = () => ({ id: 'test', accessibleRegionIds: ['R01'], lockedDestinationIds: ['BB-D0002'], teams: [
  { id: 'team-a', name: 'Équipe simulée A', destinationId: 'BB-D0001' },
  { id: 'team-b', name: 'Équipe simulée B', destinationId: 'BB-D0002' },
] });

test('pilot scenarios preserve all twelve visible regions and expose 1, 6, 12 accessible regions', () => {
  for (const [id, count] of [['S01', 1], ['S03', 6], ['S05', 12]]) {
    const s = new WorldSimulation(repository, createPilotScenario(repository, id));
    assert.equal(s.getRegions().length, 12);
    assert.equal(s.getRegions().filter(r => r.access === 'accessible').length, count);
    assert.equal(s.getDestination('BB-D0004').access, id === 'S05' ? 'accessible' : 'locked');
  }
});
test('region locks dominate destination access, with separate lock reasons', () => {
  const s = new WorldSimulation(repository, config());
  assert.equal(s.getDestination('BB-D0001').access, 'accessible');
  assert.equal(s.getDestination('BB-D0002').lockReason, 'destination-locked');
  assert.equal(s.getDestination('BB-D0003').lockReason, 'region-locked');
  assert.equal(s.getDestination('BB-D0002').teams.length, 0);
  assert.equal(s.getDestination('BB-D0003').teams.length, 0);
});
test('empty regions and available destinations without teams remain accessible', () => {
  const s = new WorldSimulation(repository, { ...config(), accessibleRegionIds: ['R01', 'R02', 'R03'] });
  assert.equal(s.getRegion('R03').access, 'accessible');
  assert.deepEqual(s.getDestinationsForRegion('R03'), []);
  assert.equal(s.getDestination('BB-D0003').access, 'accessible');
  assert.deepEqual(s.getDestination('BB-D0003').teams, []);
  assert.deepEqual(s.simulateChallenge('BB-D0003', 'team-a'), { ok: false, reason: 'no-teams' });
});
test('simulated challenge validates the chosen opponent and never changes access', () => {
  const s = new WorldSimulation(repository, config());
  const expected = { ok: true, challenge: { kind: 'simulated', scenarioId: 'test', destinationId: 'BB-D0001', opponentId: 'team-a' } };
  assert.deepEqual(s.simulateChallenge('BB-D0001', 'team-a'), expected);
  assert.deepEqual(s.simulateChallenge('BB-D0001', 'team-a'), expected);
  assert.deepEqual(s.simulateChallenge('BB-D0001', 'team-b'), { ok: false, reason: 'invalid-opponent' });
  assert.deepEqual(s.simulateChallenge('BB-D0002', 'team-b'), { ok: false, reason: 'destination-locked' });
  assert.deepEqual(s.simulateChallenge('BB-D0003', 'team-a'), { ok: false, reason: 'region-locked' });
  assert.deepEqual(s.simulateChallenge('missing', 'team-a'), { ok: false, reason: 'unknown-destination' });
  assert.equal(s.getDestination('BB-D0002').access, 'locked');
});
test('scenario switches replace the snapshot without mutating earlier scenarios', () => {
  const first = new WorldSimulation(repository, createPilotScenario(repository, 'S01'));
  const next = new WorldSimulation(repository, createPilotScenario(repository, 'S05'));
  assert.equal(first.getRegion('R12').access, 'locked');
  assert.equal(next.getRegion('R12').access, 'accessible');
  assert.deepEqual(createPilotScenario(repository, 'S01'), createPilotScenario(repository, 'S01'));
});
test('S07 and S09 explicitly cover a locked destination and a city without teams', () => {
  const locked = new WorldSimulation(repository, createPilotScenario(repository, 'S07'));
  const empty = new WorldSimulation(repository, createPilotScenario(repository, 'S09'));
  assert.equal(locked.getDestination('BB-D0001').lockReason, 'destination-locked');
  assert.equal(empty.getDestination('BB-D0001').access, 'accessible');
  assert.equal(empty.getDestination('BB-D0001').teams.length, 0);
  assert.equal(empty.getDestination('BB-D0002').teams.length, 2);
});
test('rejects unknown IDs, duplicates and invalid team definitions', () => {
  const bad = patch => assert.throws(() => new WorldSimulation(repository, { ...config(), ...patch }), /WorldSimulation/);
  bad({ id: '' }); bad({ accessibleRegionIds: ['R00'] }); bad({ accessibleRegionIds: ['R01', 'R01'] });
  bad({ lockedDestinationIds: ['missing'] }); bad({ lockedDestinationIds: ['BB-D0002', 'BB-D0002'] });
  bad({ teams: [{ id: 'x', name: 'X', destinationId: 'missing' }] });
  bad({ teams: [{ id: 'x', name: '', destinationId: 'BB-D0001' }] });
  bad({ teams: [config().teams[0], config().teams[0]] });
  assert.throws(() => createPilotScenario(repository, 'S99'), /WorldSimulation/);
});
test('input and output snapshots cannot mutate simulation state', () => {
  const c = config(), s = new WorldSimulation(repository, c);
  c.accessibleRegionIds.push('R02'); c.teams[0].name = 'Modified';
  assert.equal(s.getRegion('R02').access, 'locked');
  assert.equal(s.getDestination('BB-D0001').teams[0].name, 'Équipe simulée A');
  assert.throws(() => { s.getDestination('BB-D0001').teams[0].name = 'Modified'; }, TypeError);
  assert.throws(() => { s.getRegions().push({}); }, TypeError);
  assert.equal(s.getRegion('missing'), undefined);
  assert.equal(s.getDestination('missing'), undefined);
  assert.deepEqual(s.getDestinationsForRegion('missing'), []);
});
