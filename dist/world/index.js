// Public World API. Presentation modules retain their existing browser entry points.
export { MapCamera } from './camera.js';
export { WorldRepository, containsPoint } from './repository.js';
export { Navigation } from './navigation.js';
export { getVisibleCandidates, projectCandidates, detectCollisions, buildClusters, resolveCluster, resolveLabels, getDensityDiagnostics } from './density.js';
// Explicit experimental API: scenarios are snapshots, not game progression.
export { WorldSimulation, createPilotScenario } from './simulation.js';
