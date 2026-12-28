import { type LabConfig } from './config.js';
export declare function percentiles(values: readonly number[]): {
    count: number;
    min: number;
    p50: number;
    p95: number;
    p99: number;
    max: number;
    mean: number;
    method: string;
} | null;
export type Clock = () => number;
export declare function measureMatch(config: LabConfig, now: Clock): Promise<{
    schema: "bb-perf-sample-v1";
    config: LabConfig;
    durations: {
        simulationMs: number;
        validationMs: number;
        exportMs: number;
        hashMs: number;
        totalMs: number;
    };
    score: readonly number[];
    expanded: number;
    frames: number;
    events: number;
    fingerprint: string;
    archiveCodeUnits: number;
    memoryBytes: null;
    energy: null;
}>;
export declare function performancePlan(input: unknown): {
    schema: "bb-perf-plan-v1";
    qualification: "diagnostic-only";
    base: LabConfig;
    warmups: number;
    samples: number;
    stability: number;
    cases: {
        id: number;
        phase: string;
        config: {
            seed: number;
            receiver: 0 | 1;
            teams: readonly [string, string];
            levels: readonly [import("../ai/search.js").Level, import("../ai/search.js").Level];
            turnsPerHalf?: number;
            versions?: readonly [import("../ai/match.js").AiVersion, import("../ai/match.js").AiVersion];
            v2Budgets?: readonly [number, number];
        };
    }[];
    limitations: string[];
};
