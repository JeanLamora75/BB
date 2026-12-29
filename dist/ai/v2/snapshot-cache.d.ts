import { SearchBudget, type TacticalView } from '../paths.js';
import { TacticalSnapshotSession } from './tactical-snapshot.js';
import type { ComputationBudget } from './computation-budget.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare class SnapshotCache {
    private readonly capacity;
    private readonly ledger?;
    private readonly entries;
    private hits;
    private misses;
    private saved;
    private evictions;
    constructor(capacity?: number, ledger?: ComputationBudget | undefined);
    snapshot(view: TacticalView, budget: SearchBudget, anchor: number | null, missions?: ReadonlyMap<number, readonly number[]>): Snapshot;
    clear(): void;
    usage(): Readonly<{
        hits: number;
        misses: number;
        savedExpansions: number;
        evictions: number;
        entries: number;
    }>;
}
export {};
