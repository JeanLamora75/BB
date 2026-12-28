import type { Drive } from '../../match/drive.js';
import { SearchBudget, type MatchContext } from '../paths.js';
import { type OffensiveDecision } from './offense.js';
import { type DefensiveDecision } from './defense.js';
import { type ExecutionResult } from './executor.js';
export type OffensiveTrace = Readonly<{
    decision: OffensiveDecision | DefensiveDecision;
    budgetBefore: number;
    budgetAfter: number;
    execution: ExecutionResult | null;
    searchAttempts?: readonly {
        limit: number;
        used: number;
        outcome: string;
        cache?: {
            misses: number;
            hits: number;
            savedExpansions: number;
        };
    }[];
}>;
export type OffensiveTurnResult = Readonly<{
    ended: boolean;
    strategyId?: string;
    reason: 'score' | 'turnover' | 'phase-change' | 'blocked' | 'unsupported-context' | 'budget-exhausted' | 'no-useful-action' | 'invalidated' | 'safety-limit' | 'bonus-deferred' | 'exception';
    error?: string;
    searchStop?: 'global-exhausted' | 'search-truncated' | 'no-useful-action';
    participation: Readonly<{
        eligible: number;
        activated: number;
        rate: number | null;
        interrupted: boolean;
    }>;
    used: number;
    decisions: readonly OffensiveTrace[];
}>;
export declare function decisionAllowance(remaining: number, initial: number, available: number, ordinaryOffense: boolean, followUp?: 'breach' | 'receiver'): number;
export declare const PARTICIPATION_TARGET = 0.8;
export declare const COMPLEMENTARY_SHARE = 0.4;
export declare function participationBudget(initial: number, remaining: number, eligibleAtStart: number, activated: number, available: number, urgent: boolean): {
    target: number;
    missing: number;
    reserve: number;
    primary: number;
    complementary: number;
};
export declare function playTurnV2(d: Drive, budget: SearchBudget, match?: MatchContext, stalledTurns?: number): OffensiveTurnResult;
export declare const playOffensiveTurn: typeof playTurnV2;
export { experimentalDecision, experimentalStep, type ExperimentalLimits, type ExperimentalState } from './experimental-controller.js';
export { playExperimentalTurn } from './experimental-turn.js';
