import { MapCamera, type Bounds, type Point, type Viewport } from './camera.js';
export type DensityCandidate = Readonly<Point & {
    id: string;
    regionId: string;
    category: 'M' | 'V' | 'P' | 'L';
    access: 'accessible' | 'locked';
    radius: number;
}>;
export type ProjectedCandidate = DensityCandidate & Readonly<{
    screen: Point;
}>;
export type DensityItem = Readonly<{
    id: string;
    regionId: string;
    memberIds: readonly string[];
    members: readonly ProjectedCandidate[];
    count: number;
    accessibleCount: number;
    access: 'accessible' | 'mixed' | 'locked';
    bounds: Bounds;
    anchor: Point;
    radius: number;
}>;
export type Label = Readonly<{
    id: string;
    rect: Bounds;
}>;
export type ClusterResolution = Readonly<{
    kind: 'zoom';
    camera: MapCamera;
    members: readonly ProjectedCandidate[];
}> | Readonly<{
    kind: 'list';
    members: readonly ProjectedCandidate[];
}>;
export declare function getVisibleCandidates(candidates: readonly DensityCandidate[], regionId: string, camera: MapCamera, margin?: number): readonly DensityCandidate[];
export declare function projectCandidates(candidates: readonly DensityCandidate[], camera: MapCamera): readonly ProjectedCandidate[];
export declare function detectCollisions(candidates: readonly ProjectedCandidate[], previous?: readonly (readonly string[])[]): readonly (readonly [string, string])[];
export declare function buildClusters(candidates: readonly ProjectedCandidate[], previous?: readonly (readonly string[])[], groupRadius?: number): readonly DensityItem[];
export declare function resolveCluster(group: DensityItem, candidates: readonly DensityCandidate[], camera: MapCamera, groupRadius?: number): ClusterResolution;
export declare function resolveLabels(items: readonly DensityItem[], labels: readonly Label[], selected?: string | null, focused?: string | null, viewport?: Viewport): readonly string[];
export declare function getDensityDiagnostics(items: readonly DensityItem[]): Readonly<{
    destinationCount: number;
    groupCount: number;
    singleCount: number;
    residualCollisions: number;
}>;
