import type { ComputationBudget } from './computation-budget.js';
import { type TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
import { type PlanProgress } from './collective-plan.js';
export declare function defensivePressure(view: TacticalView, actions: readonly MacroAction[], combat: readonly CombatMacro[], limits?: {
    checks: number;
    intents: number;
}, ledger?: ComputationBudget): Readonly<{
    intents: readonly Readonly<{
        kind: "pressure" | "block" | "blitz" | "supported-block" | "supported-blitz";
        first: MoveMacro | CombatMacro;
        attack: CombatMacro | null;
        plan: PlanProgress | null;
        pressureGain: number;
        safeKnockdown: number | null;
        turnover: number | null;
        lostLanes: readonly number[] | null;
        lostReceivers: readonly number[] | null;
        lostPasses: readonly number[] | null;
        conditional: true;
    }>[];
    diagnostics: Readonly<{
        checks: number;
        truncated: boolean;
        omitted: number;
        coverage: "supplied-actions-only";
    }>;
}>;
