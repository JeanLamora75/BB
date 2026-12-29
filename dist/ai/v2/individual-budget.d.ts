import { type ComputationBudget, type ComputationCounts } from './computation-budget.js';
export declare class IndividualBudgetPool {
    private readonly ledger;
    private readonly wallets;
    private readonly entitlement;
    constructor(ledger: ComputationBudget, actors: readonly number[], initial: ComputationCounts, percent?: number);
    individual(id: number, request: Partial<ComputationCounts>): ComputationBudget;
    collective(request: Partial<ComputationCounts>): ComputationBudget;
    retire(id: number): void;
    retain(ids: readonly number[]): void;
    snapshot(): Readonly<{
        individual: readonly Readonly<{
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
            id: number;
        }>[];
        collective: Readonly<{
            [k: string]: number;
        }>;
    }>;
    close(): void;
}
