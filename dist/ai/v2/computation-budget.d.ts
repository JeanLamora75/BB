export declare const COMPUTATION_KINDS: readonly ["paths", "candidates", "checks", "replays", "draws", "nodes", "states", "cacheEntries"];
export type ComputationKind = typeof COMPUTATION_KINDS[number];
export type ComputationCounts = Readonly<Record<ComputationKind, number>>;
export declare class ComputationBudget {
    private readonly release?;
    private readonly spent;
    private readonly reserved;
    private readonly denied;
    private readonly limits;
    private closed;
    private children;
    constructor(limits: ComputationCounts, release?: ((used: ComputationCounts, denied: ComputationCounts) => void) | undefined);
    remaining(k: ComputationKind): number;
    take(k: ComputationKind, n?: number): boolean;
    takeAll(request: Partial<ComputationCounts>): boolean;
    child(request: Partial<ComputationCounts>): ComputationBudget;
    close(): void;
    snapshot(): Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }>;
}
export declare class ComputationMetrics {
    private readonly now;
    private readonly phases;
    constructor(now: () => number);
    measure<T>(phase: string, run: () => T): T;
    snapshot(): Readonly<{
        [k: string]: Readonly<{
            calls: number;
            elapsed: number;
        }>;
    }>;
}
