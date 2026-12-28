import type { ComputationBudget } from './computation-budget.js';
import { type TacticalView } from '../paths.js';
import { type DestinationEntry } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
import { type PlanProgress } from './collective-plan.js';
export type DefensivePlan = Readonly<{
    plan: PlanProgress;
    kind: 'pressure-cover' | 'recover-cover' | 'dislodge-recover';
    first: DestinationEntry | CombatMacro;
    conditional: true;
    gain: number;
}>;
export declare function generateCollectiveDefense(view: TacticalView, entries: readonly DestinationEntry[], combat: readonly CombatMacro[], limit?: number, pairLimit?: number, ledger?: ComputationBudget): Readonly<{
    candidates: readonly Readonly<{
        plan: PlanProgress;
        kind: "pressure-cover" | "recover-cover" | "dislodge-recover";
        first: DestinationEntry | CombatMacro;
        conditional: true;
        gain: number;
    }>[];
    omitted: number;
    examined: number;
    truncated: boolean;
}>;
