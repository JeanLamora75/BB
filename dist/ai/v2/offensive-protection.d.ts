import type { ComputationBudget } from './computation-budget.js';
import type { TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
import { type PlanProgress } from './collective-plan.js';
type Mode = 'prepare-advance' | 'advance-rebuild' | 'prepare-advance-rebuild' | 'rebuild';
export type ProtectionIntent = Readonly<{
    mode: Mode;
    first: MoveMacro;
    plan: PlanProgress;
    destination: number;
    progress: number;
    exposureBefore: number;
    exposureAfter: number;
    conditional: true;
}>;
export declare function offensiveProtection(view: TacticalView, actions: readonly MacroAction[], limits?: {
    checks: number;
    plans: number;
}, ledger?: ComputationBudget): Readonly<{
    intents: readonly Readonly<{
        mode: Mode;
        first: MoveMacro;
        plan: PlanProgress;
        destination: number;
        progress: number;
        exposureBefore: number;
        exposureAfter: number;
        conditional: true;
    }>[];
    diagnostics: Readonly<{
        checks: number;
        truncated: boolean;
        coverage: "supplied-actions-only";
    }>;
}>;
export {};
