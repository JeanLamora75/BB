import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Navigation } from '../dist/world/navigation.js';
import { createPilotScenario } from '../dist/world/simulation.js';

const regions = Array.from({ length: 12 }, (_, i) => ({
  regionId: `R${String(i + 1).padStart(2, '0')}`,
  geometryBounds: { x: 100 + i * 50, y: 200, width: 400, height: 300 },
  viewBounds: null,
}));
regions[1].viewBounds = { x: 120, y: 150, width: 500, height: 400 };
const destinations = [
  { id: 'D1', regionId: 'R01' }, { id: 'D2', regionId: 'R01' },
  { id: 'D3', regionId: 'R02' }, { id: 'D4', regionId: 'R12' },
];
const repository = {
  getRegions: () => regions, getDestinations: () => destinations,
  getRegion: id => regions.find(r => r.regionId === id),
};
const scenario = id => createPilotScenario(repository, id);
const make = (id = 'S01') => new Navigation(repository, scenario(id), { width: 800, height: 600 });
const success = result => { assert.equal(result.ok, true); return result.state; };
const denied = (result, reason, before) => { assert.equal(result.ok, false); assert.equal(result.reason, reason); assert.deepEqual(result.state, before); };
const team = id => `SIM-${id}-A`;

test('starts in player mode with the complete world fitted, then three selections reach the simulated challenge', () => {
  const n = make(); const start = n.getState();
  assert.equal(start.mode, 'player'); assert.equal(start.view.kind, 'world'); assert.equal(start.camera.zoom, 1);
  assert.deepEqual(start.camera.bounds, { x: 0, y: 0, width: 1448, height: 1086 });
  assert.equal(success(n.selectRegion('R01')).view.kind, 'region');
  assert.equal(success(n.selectDestination('D1')).view.kind, 'destination');
  assert.equal(n.getDestination().teams.length, 2);
  const end = success(n.selectOpponent(team('D1')));
  assert.equal(end.view.kind, 'challenge'); assert.equal(end.view.challenge.kind, 'simulated');
  assert.equal(end.view.challenge.opponentId, team('D1'));
});
test('locked or unknown regions and invalid transitions leave the current view intact', () => {
  const n = make(), before = n.getState();
  denied(n.selectRegion('R12'), 'region-locked', before);
  denied(n.selectRegion('R00'), 'unknown-region', before);
  denied(n.selectDestination('D1'), 'wrong-view', before);
  denied(n.selectOpponent(team('D1')), 'wrong-view', before);
  denied(n.back(), 'at-world', before);
  success(n.selectRegion('R01')); denied(n.selectRegion('R01'), 'wrong-view', n.getState());
});
test('destination selection stays within its current region and respects destination locks', () => {
  const n = make('S07'); success(n.selectRegion('R01')); const before = n.getState();
  denied(n.selectDestination('D1'), 'destination-locked', before);
  denied(n.selectDestination('D3'), 'wrong-region', before);
  denied(n.selectDestination('unknown'), 'unknown-destination', before);
  success(n.selectDestination('D2'));
});
test('a region without destinations is navigable and a destination without teams can be consulted', () => {
  const n = make('S09'); success(n.selectRegion('R01')); success(n.selectDestination('D1'));
  assert.deepEqual(n.getDestination().teams, []); denied(n.selectOpponent(team('D1')), 'no-teams', n.getState());
  success(n.setScenario(scenario('S05'))); success(n.selectRegion('R03'));
  assert.deepEqual(n.getDestinationsForRegion(), []); assert.equal(n.getState().view.kind, 'region');
});
test('back restores the destination then region and world with their own exact camera contexts', () => {
  const n = make(); n.zoomAt({ x: 400, y: 300 }, 2); n.pan({ x: -40, y: 25 });
  const world = n.getState().camera;
  success(n.selectRegion('R01')); n.zoomAt({ x: 400, y: 300 }, 3); n.pan({ x: 20, y: -30 });
  const regional = n.getState().camera;
  success(n.selectDestination('D1'));
  denied(n.selectOpponent(team('D2')), 'invalid-opponent', n.getState());
  success(n.selectOpponent(team('D1')));
  assert.equal(success(n.back()).view.kind, 'destination'); assert.equal(n.getState().camera, regional);
  assert.equal(success(n.back()).view.kind, 'region'); assert.equal(n.getState().camera, regional);
  assert.equal(success(n.back()).view.kind, 'world'); assert.equal(n.getState().camera, world);
  success(n.selectRegion('R01')); assert.equal(n.getState().camera, regional);
});
test('resize uses the new viewport and preserves camera center and relative zoom where bounds permit', () => {
  const n = make(); n.zoomAt({ x: 400, y: 300 }, 2); const world = n.getState().camera;
  success(n.selectRegion('R01')); n.zoomAt({ x: 400, y: 300 }, 3);
  const region = n.getState().camera;
  success(n.selectDestination('D1')); success(n.resize({ width: 600, height: 800 }));
  const resized = n.getState().camera; assert.equal(resized.zoom, region.zoom); assert.deepEqual(resized.center, region.center);
  success(n.back()); success(n.back());
  assert.deepEqual(n.getState().camera.getMatrix(), world.resize({ width: 600, height: 800 }).getMatrix());
});
test('mode changes preserve context and never bypass locks; scenario reset starts from the complete world', () => {
  const n = make(); n.zoomAt({ x: 400, y: 300 }, 2); const camera = n.getState().camera;
  assert.equal(success(n.setMode('lab')).mode, 'lab'); assert.equal(n.getState().camera, camera);
  denied(n.selectRegion('R12'), 'region-locked', n.getState());
  success(n.selectRegion('R01')); success(n.selectDestination('D1'));
  assert.equal(success(n.setScenario(scenario('S05'))).view.kind, 'world');
  assert.equal(n.getState().mode, 'lab'); assert.equal(n.getState().camera.zoom, 1);
  success(n.selectRegion('R12')); assert.equal(success(n.reset()).view.kind, 'world');
  assert.equal(n.getState().scenarioId, 'S05'); assert.equal(n.getState().camera.zoom, 1);
  assert.equal(success(n.setMode('player')).mode, 'player');
});
test('geometry-only framing is explicit, never presented as certified artistic framing', () => {
  const n = make('S05'); assert.equal(n.getState().framing, 'master');
  assert.equal(success(n.selectRegion('R01')).framing, 'geometry-diagnostic');
  assert.deepEqual(n.getState().camera.bounds, regions[0].geometryBounds);
  success(n.back()); assert.equal(success(n.selectRegion('R02')).framing, 'provided-view');
  assert.deepEqual(n.getState().camera.bounds, regions[1].viewBounds);
});
test('invalid camera commands and scenario changes fail without partially changing navigation state', () => {
  const n = make(); const before = n.getState();
  assert.throws(() => n.resize({ width: 0, height: 600 }), RangeError);
  assert.throws(() => n.zoomAt({ x: 1, y: 1 }, NaN), RangeError);
  assert.throws(() => n.setScenario({ ...scenario('S01'), accessibleRegionIds: ['R00'] }), /WorldSimulation/);
  assert.throws(() => n.setMode('unknown'), RangeError);
  assert.deepEqual(n.getState(), before);
});
test('state and view snapshots cannot be modified by a consumer', () => {
  const n = make(); success(n.selectRegion('R01')); const state = n.getState();
  assert.throws(() => { state.view.regionId = 'R12'; }, TypeError);
  assert.throws(() => { state.camera.center.x = 0; }, TypeError);
  success(n.selectDestination('D1')); assert.equal(state.view.kind, 'region');
  success(n.recenter()); assert.equal(n.getState().camera.zoom, 1);
});

test('exposes all region access states without exposing world destinations', () => {
  const n = make();
  assert.equal(n.getRegions().length, 12);
  assert.equal(n.getRegions().filter(r => r.access === 'accessible').length, 1);
  assert.deepEqual(n.getDestinationsForRegion(), []);
  success(n.setScenario(scenario('S05')));
  assert.equal(n.getRegions().filter(r => r.access === 'accessible').length, 12);
});
test('applies a targeted regional camera atomically and preserves it on back', () => {
  const n = make('S05');
  const world = n.getState().camera;
  denied(n.applyRegionCamera(world), 'wrong-view', n.getState());
  success(n.selectRegion('R01'));
  const before = n.getState();
  const target = before.camera.zoomAt({ x: 400, y: 300 }, 3).pan({ x: 20, y: -30 });
  denied(n.applyRegionCamera(world), 'incompatible-camera', before);
  denied(n.applyRegionCamera(target.resize({ width: 900, height: 600 })), 'incompatible-camera', before);
  success(n.applyRegionCamera(target));
  assert.deepEqual(n.getState().camera.getMatrix(), target.getMatrix());
  success(n.selectDestination('D1')); success(n.back());
  assert.deepEqual(n.getState().camera.getMatrix(), target.getMatrix());
  success(n.back()); assert.equal(n.getState().camera, world);
});

test('decorative framing fits the whole frame without changing logical geography',()=>{
  const n=make('S05'),base=n.getState().camera.bounds;
  const frame={x:0,y:-63,width:1448,height:1193};
  let s=success(n.setPresentationBounds(frame));assert.deepEqual(s.camera.bounds,frame);
  assert.equal(s.camera.zoom,1);assert.deepEqual(s.camera.center,{x:724,y:533.5});
  const p=s.camera.worldToScreen({x:0,y:-63}),q=s.camera.worldToScreen({x:1448,y:1130});
  assert.ok(p.x>=-1e-8&&p.y>=-1e-8&&q.x<=800+1e-8&&q.y<=600+1e-8);
  n.zoomAt({x:400,y:300},2);assert.equal(n.getState().camera.zoom,2);
  success(n.setPresentationBounds(null));assert.deepEqual(n.getState().camera.bounds,base);
  assert.equal(n.getState().camera.zoom,2);
  denied(n.setPresentationBounds({x:0,y:0,width:1,height:1}),'incompatible-camera',n.getState());
  success(n.recenter());assert.equal(n.getState().camera.zoom,1);
});
test('regional decorative camera is retained across destination, challenge and back',()=>{
  const n=make('S05');success(n.selectRegion('R02'));
  const base=n.getState().camera.bounds;
  const frame={x:base.x,y:base.y-40,width:base.width,height:base.height+80};
  success(n.setPresentationBounds(frame));n.zoomAt({x:400,y:300},2);
  const camera=n.getState().camera;success(n.selectDestination('D3'));success(n.back());
  assert.equal(n.getState().camera,camera);success(n.back());success(n.selectRegion('R02'));
  assert.equal(n.getState().camera,camera);success(n.setPresentationBounds(null));
  assert.deepEqual(n.getState().camera.bounds,base);
});
