import { MapCamera, type Bounds, type Point, type Viewport } from './camera.js';
import type { WorldRepository } from './repository.js';
import { type ChallengeResult, type DestinationState, type RegionState, type Scenario } from './simulation.js';
export type NavigationRepository = Pick<WorldRepository, 'getRegions' | 'getDestinations' | 'getRegion'>;
export type NavigationMode = 'player' | 'lab';
type Challenge = Extract<ChallengeResult, {
    ok: true;
}>['challenge'];
export type NavigationView = Readonly<{
    kind: 'world';
}> | Readonly<{
    kind: 'region';
    regionId: string;
}> | Readonly<{
    kind: 'destination';
    regionId: string;
    destinationId: string;
}> | Readonly<{
    kind: 'challenge';
    regionId: string;
    destinationId: string;
    challenge: Challenge;
}>;
export type Framing = 'master' | 'provided-view' | 'geometry-diagnostic';
export type NavigationState = Readonly<{
    mode: NavigationMode;
    scenarioId: string;
    view: NavigationView;
    camera: MapCamera;
    framing: Framing;
}>;
export type NavigationReason = Extract<ChallengeResult, {
    ok: false;
}>['reason'] | 'unknown-region' | 'wrong-view' | 'wrong-region' | 'at-world' | 'incompatible-camera';
export type NavigationResult = Readonly<{
    ok: true;
    state: NavigationState;
}> | Readonly<{
    ok: false;
    reason: NavigationReason;
    state: NavigationState;
}>;
export declare class Navigation {
    #private;
    constructor(repository: NavigationRepository, scenario: Scenario, viewport: Viewport);
    getState(): NavigationState;
    getRegions(): readonly RegionState[];
    getDestination(): DestinationState | undefined;
    getDestinationsForRegion(): readonly DestinationState[];
    selectRegion(regionId: string): NavigationResult;
    selectDestination(destinationId: string, allowCrossRegion?: boolean): NavigationResult;
    selectOpponent(opponentId: string): NavigationResult;
    back(): NavigationResult;
    setPresentationBounds(bounds: Bounds | null): NavigationResult;
    applyRegionCamera(camera: MapCamera): NavigationResult;
    zoomAt(anchor: Point, factor: number): NavigationResult;
    pan(delta: Point): NavigationResult;
    recenter(): NavigationResult;
    resize(viewport: Viewport): NavigationResult;
    setMode(mode: NavigationMode): NavigationResult;
    setScenario(scenario: Scenario): NavigationResult;
    reset(): NavigationResult;
}
export {};
