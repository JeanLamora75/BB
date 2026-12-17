// Public World API. Presentation modules retain their existing browser entry points.
export { MapCamera } from './camera.js';
export type { Point, Viewport, Bounds, CameraKind, Matrix } from './camera.js';
export { WorldRepository, containsPoint } from './repository.js';
export type { Territory, Surface, RegionInput, Region, DestinationInput, Destination, RepositoryInput } from './repository.js';
export { Navigation } from './navigation.js';
export type { NavigationRepository, NavigationMode, NavigationView, Framing, NavigationState, NavigationReason, NavigationResult } from './navigation.js';
export { getVisibleCandidates, projectCandidates, detectCollisions, buildClusters, resolveCluster, resolveLabels, getDensityDiagnostics } from './density.js';
export type { DensityCandidate, ProjectedCandidate, DensityItem, Label, ClusterResolution } from './density.js';
// Explicit experimental API: scenarios are snapshots, not game progression.
export { WorldSimulation, createPilotScenario } from './simulation.js';
export type { SimulationRepository, Access, LockReason, SimulatedTeam, Scenario, RegionState, DestinationState, ChallengeResult, PilotScenarioId } from './simulation.js';
