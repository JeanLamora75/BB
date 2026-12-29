import type { ComputationBudget } from './computation-budget.js';
import { SearchBudget, type TacticalView } from '../paths.js';
import { type ReachMap } from './reach-map.js';
export declare class TacticalSnapshotSession {
    private readonly view;
    private readonly ledger?;
    private readonly cache;
    private readonly base;
    private readonly corridors;
    private hits;
    constructor(view: TacticalView, budget: SearchBudget, ledger?: ComputationBudget | undefined, missions?: ReadonlyMap<number, readonly number[]>);
    snapshot(anchor: number | null): Readonly<{
        corridor: Readonly<{
            anchor: number | null;
            cells: readonly import("./corridor-map.js").CorridorCell[];
            lanes: readonly import("./corridor-map.js").LaneSummary[];
            reachAvailable: boolean;
            reachTruncated: boolean;
        }>;
        diagnostics: Readonly<{
            corridorBuilds: number;
            corridorCacheHits: number;
            allowance: number;
            used: number;
            remaining: number;
            own: Readonly<{
                available: boolean;
                truncated: boolean;
                reachable: number;
                unknown: number;
                notFound: number;
                ineligible: number;
            }>;
            opponent: Readonly<{
                available: boolean;
                truncated: boolean;
                reachable: number;
                unknown: number;
                notFound: number;
                ineligible: number;
            }>;
            threatContext: "unavailable" | "projected";
            threatTruncated: boolean;
            blitzCandidates: number;
            pathCacheHits: number;
            pathCacheMisses: number;
            savedExpansions: number;
            geometryBuilds: 1;
            controlBuilds: 1;
        }>;
        geometry: Readonly<{
            cells: readonly import("./tactical-map.js").CellInfluence[];
            relations: readonly import("./tactical-map.js").PlayerRelations[];
            attackX: readonly [number, number];
        }>;
        own: Readonly<{
            players: readonly import("./reach-map.js").PlayerReachMap[];
            expanded: number;
            truncated: boolean;
        }>;
        threat: Readonly<{
            reach: ReachMap | null;
            blitzes: readonly import("./threat-map.js").BlitzThreat[];
            truncated: boolean;
            expanded: number;
            context: "projected" | "unavailable";
        }>;
        control: Readonly<{
            cells: readonly import("./control-map.js").ControlCell[];
            players: readonly import("./control-map.js").LocalBalance[];
            reachAvailable: readonly [boolean, boolean];
            reachTruncated: readonly [boolean, boolean];
        }>;
        missions: readonly Readonly<{
            player: number;
            targets: readonly number[];
        }>[];
    }>;
}
