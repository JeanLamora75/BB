import { ComputationBudget } from './computation-budget.js';
import type { OffensiveLimits } from './offensive-decision.js';
import type { DefensiveLimits } from './defensive-decision.js';
export type DecisionLimits = OffensiveLimits | DefensiveLimits;
export declare function reserveDecision<T extends DecisionLimits>(parent: ComputationBudget, limits: T): {
    scope: ComputationBudget;
    limits: T;
};
export declare function chargeDecision(scope: ComputationBudget, detail: {
    tree: {
        usage: {
            expandedNodes: number;
            replays: number;
            draws: number;
        };
        regeneration: {
            states: number;
            pathExpansions: number;
        };
    };
    evaluation: {
        usage: {
            states: number;
            pathExpansions: number;
        };
    };
}): void;
export declare function forfeitUnreportedDecision(scope: ComputationBudget): void;
