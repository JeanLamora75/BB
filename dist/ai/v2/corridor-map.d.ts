import type { TacticalMapInput } from './tactical-map.js';
import type { ReachMap } from './reach-map.js';
export type Lane = 'upper-wing' | 'center' | 'lower-wing';
export type CorridorCell = Readonly<{
    at: number;
    lane: Lane;
    depth: number;
    progress: number | null;
    empty: boolean;
    enemyZones: number;
    open: boolean;
    gap: boolean;
    connected: boolean;
    distanceFromAnchor: number | null;
    arrivals: readonly Readonly<{
        player: number;
        success: number;
    }>[];
    unknown: readonly number[];
}>;
export type LaneSummary = Readonly<{
    lane: Lane;
    openCells: number;
    connectedCells: number;
    furthestDepth: number | null;
    gaps: number;
}>;
export type CorridorMap = Readonly<{
    anchor: number | null;
    cells: readonly CorridorCell[];
    lanes: readonly LaneSummary[];
    reachAvailable: boolean;
    reachTruncated: boolean;
}>;
export declare function buildCorridorMap(view: TacticalMapInput, anchor: number | null, reach?: ReachMap | null, control?: Readonly<{
    cells: readonly import("./control-map.js").ControlCell[];
    players: readonly import("./control-map.js").LocalBalance[];
    reachAvailable: readonly [boolean, boolean];
    reachTruncated: readonly [boolean, boolean];
}>): CorridorMap;
