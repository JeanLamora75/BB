import type { ComputationBudget } from './computation-budget.js';
import { type TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
import { type PlanProgress } from './collective-plan.js';
export declare function coordinateDefense(view: TacticalView, actions: readonly MacroAction[], combat: readonly CombatMacro[], limits?: {
    pairs: number;
    plans: number;
}, ledger?: ComputationBudget): Readonly<{
    candidates: readonly {
        kind: "support" | "recovery" | "screen-pair" | "support-recover";
        first: MoveMacro | CombatMacro;
        plan: PlanProgress;
    }[];
    diagnostics: Readonly<{
        checks: number;
        truncated: boolean;
        omitted: number;
    }>;
}>;
