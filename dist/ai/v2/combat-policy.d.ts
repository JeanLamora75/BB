import type { ComputationBudget } from './computation-budget.js';
import type { Drive, Retry } from '../../match/drive.js';
import type { MatchContext, Path } from '../paths.js';
import type { MacroAction } from './macro-actions.js';
import { retryContext } from './combat-retry.js';
import { bribeContext } from './combat-attrition.js';
import { blitzContinuation } from './blitz-continuation.js';
export type BlockChoice = Readonly<{
    index: number;
    choices: readonly number[];
    follow: boolean;
    geometryValue?: number;
}>;
export type CombatPolicyEvent = 'block-truncated' | 'block-fallback' | 'block-selected' | 'block-reroll' | 'continuation-budget' | 'continuation-unavailable' | 'continuation-declined' | 'continuation-selected';
export type CombatPolicy = Readonly<{
    observe?: (event: CombatPolicyEvent) => void;
    combatCap?: Readonly<{
        paths: number;
        checks: number;
        candidates: number;
    }> | undefined;
    retry?: (context: ReturnType<typeof retryContext>) => Retry | null;
    block?: (context: Readonly<{
        retry: ReturnType<typeof retryContext>;
        faces: readonly number[];
        chooser: 0 | 1;
        choices: readonly BlockChoice[];
        truncated: boolean;
    }>) => BlockChoice | 'reroll' | null;
    bribe?: (context: ReturnType<typeof bribeContext>) => boolean | null;
    continuation?: (context: ReturnType<typeof blitzContinuation>) => Path | null;
    pushBudget?: number;
    pathBudget?: number;
    continuationLedger?: ComputationBudget | undefined;
    pushLedger?: ComputationBudget | undefined;
}>;
export declare function policyRetry(d: Drive, m: MacroAction, match: MatchContext | undefined, policy: CombatPolicy): Retry | null;
export declare function policyBlock(d: Drive, m: MacroAction, match: MatchContext | undefined, policy: CombatPolicy): boolean;
export declare function policyContinuation(d: Drive, policy: CombatPolicy): Path | null;
export declare function policyBribe(d: Drive, match: MatchContext | undefined, policy: CombatPolicy): boolean;
