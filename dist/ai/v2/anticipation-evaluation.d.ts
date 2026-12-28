import type { ComputationBudget } from './computation-budget.js';
import type { Side } from '../../index.js';
import { type MatchContext } from '../paths.js';
import { SnapshotCache } from './snapshot-cache.js';
import type { DecisionNode, ChanceNode, Leaf, AnticipationOutcome } from './anticipation-tree.js';
export type ValueInterval = Readonly<{
    lower: number;
    upper: number;
}>;
export type LeafEvaluationLimits = Readonly<{
    states: number;
    pathExpansions: number;
    perStatePaths: number;
}>;
export type EvaluatedChance = Readonly<{
    action: ChanceNode['action'];
    interval: ValueInterval;
    branches: readonly EvaluatedNode[];
    omittedProbability: number;
}>;
export type EvaluatedNode = Readonly<{
    interval: ValueInterval;
    alternatives: readonly EvaluatedChance[];
    reason: string;
    exact: boolean;
}>;
export declare function weightedInterval(branches: readonly {
    probability: number;
    interval: ValueInterval;
}[], unknown: ValueInterval): ValueInterval;
export declare function anticipationBounds(match: MatchContext, reference: Side): ValueInterval;
export declare function anticipationEvaluationKey(o: AnticipationOutcome, reference: Side, pathAllowance: number): string;
export declare function evaluateAnticipation(root: DecisionNode | Leaf, match: MatchContext, reference: Side, limits: LeafEvaluationLimits, snapshots?: SnapshotCache, ledger?: ComputationBudget): Readonly<{
    root: Readonly<{
        interval: ValueInterval;
        alternatives: readonly EvaluatedChance[];
        reason: string;
        exact: boolean;
    }>;
    bounds: Readonly<{
        lower: number;
        upper: number;
    }>;
    reference: Side;
    calibrated: false;
    usage: Readonly<{
        states: number;
        pathExpansions: number;
        unknownLeaves: number;
        partialSnapshots: number;
        cacheHits: number;
        cacheMisses: number;
        savedExpansions: number;
        cacheEntries: number;
        snapshotCache: Readonly<{
            hits: number;
            misses: number;
            savedExpansions: number;
            evictions: number;
            entries: number;
        }>;
    }>;
}>;
