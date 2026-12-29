import { type Team, type Side } from '../index.js';
import type { Level } from '../ai/search.js';
import type { AiVersion } from '../ai/match.js';
export type LabConfig = {
    readonly teams: readonly [string, string];
    readonly levels: readonly [Level, Level];
    readonly seed: number;
    readonly receiver: Side;
    readonly turnsPerHalf?: number;
    readonly versions?: readonly [AiVersion, AiVersion];
    readonly v2Budgets?: readonly [number, number];
};
export declare function labConfig(value: unknown): LabConfig;
export declare function labTeams(config: LabConfig): readonly [Team, Team];
export declare function labManifest(input: unknown): {
    teams: readonly [Team, Team];
    rngVersion: string;
    aiConfig: Readonly<{
        A: Readonly<{
            depth: 1;
            width: 1;
            budget: 250;
        }>;
        B: Readonly<{
            depth: 2;
            width: 4;
            budget: 1000;
        }>;
        C: Readonly<{
            depth: 3;
            width: 8;
            budget: 3000;
        }>;
    }>;
    fallbackConfig: Readonly<{
        version: "fallback-v1";
        perPlayer: 16;
        maxPlayers: 16;
        maxDecisions: 32;
        maxExpanded: 8192;
    }>;
    evaluationVersion: string;
    offenseVersion: string;
    defenseVersion: string;
    rerollVersion: string;
    limitations: string[];
    experimentalPreset?: string;
    experimentalLimits?: (Readonly<{
        offense: import("../ai/v2/offensive-decision.js").OffensiveLimits;
        defense: import("../ai/v2/defensive-decision.js").DefensiveLimits;
        budget?: import("../ai/v2/computation-budget.js").ComputationCounts;
        individualBudgetPercent?: number;
        fallback?: Partial<import("../ai/v2/computation-budget.js").ComputationCounts>;
    }> | null)[];
    schema: "bb-lab-manifest-v1";
    qualification: "experimental";
    config: LabConfig;
};
