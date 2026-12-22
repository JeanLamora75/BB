import { MapCamera, type Bounds, type Point, type Viewport } from './camera.js';
import type { WorldRepository } from './repository.js';
import { WorldSimulation, type ChallengeResult, type DestinationState, type RegionState, type Scenario } from './simulation.js';

export type NavigationRepository = Pick<WorldRepository, 'getRegions' | 'getDestinations' | 'getRegion'>;
export type NavigationMode = 'player' | 'lab';
type Challenge = Extract<ChallengeResult, { ok: true }>['challenge'];
export type NavigationView = Readonly<{ kind: 'world' }> | Readonly<{ kind: 'region'; regionId: string }> | Readonly<{ kind: 'destination'; regionId: string; destinationId: string }> | Readonly<{ kind: 'challenge'; regionId: string; destinationId: string; challenge: Challenge }>;
export type Framing = 'master' | 'provided-view' | 'geometry-diagnostic';
export type NavigationState = Readonly<{ mode: NavigationMode; scenarioId: string; view: NavigationView; camera: MapCamera; framing: Framing }>;
export type NavigationReason = Extract<ChallengeResult, { ok: false }>['reason'] | 'unknown-region' | 'wrong-view' | 'wrong-region' | 'at-world' | 'incompatible-camera';
export type NavigationResult = Readonly<{ ok: true; state: NavigationState }> | Readonly<{ ok: false; reason: NavigationReason; state: NavigationState }>;
type CameraEntry = Readonly<{ camera: MapCamera; framing: Framing }>;
const worldBounds: Bounds = Object.freeze({ x: 0, y: 0, width: 1448, height: 1086 });
const worldView: NavigationView = Object.freeze({ kind: 'world' });
const noDestinations: readonly DestinationState[] = Object.freeze([]);

export class Navigation {
  readonly #repository: NavigationRepository;
  #simulation: WorldSimulation;
  #mode: NavigationMode = 'player';
  #view: NavigationView = worldView;
  #viewport: Viewport;
  #cameras: Map<string, CameraEntry>;

  constructor(repository: NavigationRepository, scenario: Scenario, viewport: Viewport) {
    this.#repository = repository;
    this.#simulation = new WorldSimulation(repository, scenario);
    const camera = new MapCamera(worldBounds, viewport, 'world');
    this.#viewport = camera.viewport;
    this.#cameras = new Map([['R00', { camera, framing: 'master' }]]);
  }
  #mapId(): string { return this.#view.kind === 'world' ? 'R00' : this.#view.regionId; }
  #entry(): CameraEntry { return this.#cameras.get(this.#mapId())!; }
  getState(): NavigationState {
    const { camera, framing } = this.#entry();
    return Object.freeze({ mode: this.#mode, scenarioId: this.#simulation.scenarioId, view: this.#view, camera, framing });
  }
  getRegions(): readonly RegionState[] { return this.#simulation.getRegions(); }
  getDestination(): DestinationState | undefined {
    return this.#view.kind === 'destination' || this.#view.kind === 'challenge' ? this.#simulation.getDestination(this.#view.destinationId) : undefined;
  }
  getDestinationsForRegion(): readonly DestinationState[] {
    return this.#view.kind === 'world' ? noDestinations : this.#simulation.getDestinationsForRegion(this.#view.regionId);
  }
  #ok(): NavigationResult { return Object.freeze({ ok: true, state: this.getState() }); }
  #deny(reason: NavigationReason): NavigationResult { return Object.freeze({ ok: false, reason, state: this.getState() }); }
  #transition(view: NavigationView): NavigationResult { this.#view = Object.freeze(view); return this.#ok(); }

  selectRegion(regionId: string): NavigationResult {
    if (this.#view.kind !== 'world') return this.#deny('wrong-view');
    const region = this.#repository.getRegion(regionId), state = this.#simulation.getRegion(regionId);
    if (!region || !state) return this.#deny('unknown-region');
    if (state.access === 'locked') return this.#deny('region-locked');
    if (!this.#cameras.has(regionId)) {
      // A geometry-only view is diagnostic until its artistic framing is supplied.
      const camera = new MapCamera(region.viewBounds ?? region.geometryBounds, this.#viewport, 'region');
      this.#cameras.set(regionId, { camera, framing: region.viewBounds === null ? 'geometry-diagnostic' : 'provided-view' });
    }
    return this.#transition({ kind: 'region', regionId });
  }
  selectDestination(destinationId: string, allowCrossRegion = false): NavigationResult {
    if (this.#view.kind !== 'region') return this.#deny('wrong-view');
    const d = this.#simulation.getDestination(destinationId);
    if (!d) return this.#deny('unknown-destination');
    if (d.regionId !== this.#view.regionId && !allowCrossRegion) return this.#deny('wrong-region');
    if (d.lockReason !== null) return this.#deny(d.lockReason);
    return this.#transition({ kind: 'destination', regionId: this.#view.regionId, destinationId });
  }
  selectOpponent(opponentId: string): NavigationResult {
    if (this.#view.kind !== 'destination') return this.#deny('wrong-view');
    const result = this.#simulation.simulateChallenge(this.#view.destinationId, opponentId);
    if (!result.ok) return this.#deny(result.reason);
    return this.#transition({ kind: 'challenge', regionId: this.#view.regionId, destinationId: this.#view.destinationId, challenge: result.challenge });
  }
  back(): NavigationResult {
    const view = this.#view;
    switch (view.kind) {
      case 'world': return this.#deny('at-world');
      case 'region': return this.#transition(worldView);
      case 'destination': return this.#transition({ kind: 'region', regionId: view.regionId });
      case 'challenge': return this.#transition({ kind: 'destination', regionId: view.regionId, destinationId: view.destinationId });
    }
  }
  #replaceCamera(camera: MapCamera): NavigationResult {
    this.#cameras.set(this.#mapId(), { camera, framing: this.#entry().framing });
    return this.#ok();
  }
  // A decorative raster may extend outside the logical map. This changes only
  // camera framing, never repository geometry or destination coordinates.
  setPresentationBounds(bounds: Bounds | null): NavigationResult {
    const current = this.#entry().camera;
    const region = this.#view.kind === 'world' ? null : this.#repository.getRegion(this.#mapId())!;
    const base = region ? region.viewBounds ?? region.geometryBounds : worldBounds;
    const next = bounds ?? base;
    if (![next.x, next.y, next.width, next.height].every(Number.isFinite) ||
        next.width <= 0 || next.height <= 0 ||
        next.x > base.x || next.y > base.y ||
        next.x + next.width < base.x + base.width - 1e-8 ||
        next.y + next.height < base.y + base.height - 1e-8) return this.#deny('incompatible-camera');
    if (current.bounds.x === next.x && current.bounds.y === next.y &&
        current.bounds.width === next.width && current.bounds.height === next.height) return this.#ok();
    return this.#replaceCamera(new MapCamera(next, this.#viewport, current.kind,
      current.zoom === 1 ? undefined : current.center, current.zoom));
  }
  applyRegionCamera(camera: MapCamera): NavigationResult {
    if (this.#view.kind !== 'region') return this.#deny('wrong-view');
    const current = this.#entry().camera;
    if (!(camera instanceof MapCamera) || camera.kind !== 'region' ||
      camera.bounds.x !== current.bounds.x || camera.bounds.y !== current.bounds.y ||
      camera.bounds.width !== current.bounds.width || camera.bounds.height !== current.bounds.height ||
      camera.viewport.width !== current.viewport.width || camera.viewport.height !== current.viewport.height) return this.#deny('incompatible-camera');
    return this.#replaceCamera(camera);
  }
  zoomAt(anchor: Point, factor: number): NavigationResult { return this.#replaceCamera(this.#entry().camera.zoomAt(anchor, factor)); }
  pan(delta: Point): NavigationResult { return this.#replaceCamera(this.#entry().camera.pan(delta)); }
  recenter(): NavigationResult { return this.#replaceCamera(this.#entry().camera.recenter()); }
  resize(viewport: Viewport): NavigationResult {
    const next = new Map<string, CameraEntry>();
    for (const [id, entry] of this.#cameras) next.set(id, { ...entry, camera: entry.camera.resize(viewport) });
    this.#viewport = next.get('R00')!.camera.viewport;
    this.#cameras = next;
    return this.#ok();
  }
  setMode(mode: NavigationMode): NavigationResult {
    if (mode !== 'player' && mode !== 'lab') throw new RangeError('Invalid navigation mode');
    this.#mode = mode;
    return this.#ok();
  }
  setScenario(scenario: Scenario): NavigationResult {
    const simulation = new WorldSimulation(this.#repository, scenario);
    this.#simulation = simulation;
    return this.reset();
  }
  reset(): NavigationResult {
    const camera = new MapCamera(worldBounds, this.#viewport, 'world');
    this.#cameras = new Map([['R00', { camera, framing: 'master' }]]);
    return this.#transition(worldView);
  }
}
