import type { ComputationBudget } from './computation-budget.js';
import { type Side } from '../../index.js';
import type { Path, TacticalView } from '../paths.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
export type DestinationRole = 'touchdown' | 'recover-ball' | 'advance' | 'lateral' | 'retreat' | 'stand' | 'reposition';
export type DestinationCandidate = Readonly<{
    player: number;
    at: number;
    path: Path;
    roles: readonly DestinationRole[];
    progress: number;
    enemyZones: number;
    localBalance: number;
    source: 'reach-map';
    searchTruncated: boolean;
}>;
export type DestinationSet = Readonly<{
    side: Side;
    candidates: readonly DestinationCandidate[];
    truncated: boolean;
    unknownCells: number;
}>;
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare function generateDestinations(view: TacticalView, snapshot: Snapshot, ledger?: ComputationBudget, prioritizeBall?: boolean): DestinationSet;
export {};
