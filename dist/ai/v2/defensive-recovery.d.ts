import type { ComputationBudget } from './computation-budget.js';
import { type TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
import { type PlanProgress } from './collective-plan.js';
export declare function recoveryPhase(view: TacticalView): 'unresolved' | 'recover' | 'defend' | 'offense';
export declare function defensiveRecovery(view: TacticalView, actions: readonly MacroAction[], combat: readonly CombatMacro[], limits?: {
    checks: number;
    intents: number;
}, ledger?: ComputationBudget): Readonly<{
    phase: "recover" | "unresolved" | "defend" | "offense";
    intents: readonly Readonly<{
        kind: "pickup" | "pickup-cover" | "prepare-recovery" | "dislodge-recover";
        first: MoveMacro | CombatMacro;
        plan: PlanProgress | null;
        recoverer: number;
        goalDistance: number | null;
        conditionalSuccess: number | null;
        pressure: number | null;
        conditional: true;
    }>[];
    diagnostics: Readonly<{
        checks: number;
        truncated: boolean;
        omitted: number;
        coverage: "supplied-actions-only";
    }>;
}>;
