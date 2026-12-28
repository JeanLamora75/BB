import type { ComputationBudget } from './computation-budget.js';
import type { TacticalView } from '../paths.js';
import type { DestinationEntry } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
import type { MacroAction } from './macro-actions.js';
import type { PlanProgress } from './collective-plan.js';
export declare function buildCollectiveDecision(view: TacticalView, entries: readonly DestinationEntry[], combat: readonly CombatMacro[], actions: readonly MacroAction[], active: readonly PlanProgress[], limits?: {
    plans: number;
    entries: number;
    combat: number;
    pairs: number;
    coordinated: number;
}, ledger?: ComputationBudget): Readonly<{
    decision: Readonly<{
        registry: Readonly<{
            plans: readonly Readonly<{
                plan: import("./collective-plan.js").CollectivePlan;
                tasks: readonly import("./collective-plan.js").TaskProgress[];
                state: "active" | "completed" | "abandoned";
                reason: string | null;
            }>[];
            reservations: readonly Readonly<{
                plan: string;
                task: string;
                actor: number;
                key: import("./collective-reservations.js").ReservationKey;
            }>[];
            conflicts: readonly Readonly<{
                requested: import("./collective-reservations.js").Reservation;
                existing: import("./collective-reservations.js").Reservation;
            }>[];
        }>;
        direct: readonly MacroAction[];
        scoring: readonly MacroAction[];
        coordinated: readonly {
            plan: string;
            task: string;
            action: MacroAction;
            reservation: ReturnType<typeof import("./collective-reservations.js").assessReservationConflict>;
        }[];
        omitted: number;
        actorsSelected: number;
    }>;
    diagnostics: Readonly<{
        entriesOmitted: number;
        combatOmitted: number;
        activeOmitted: number;
        openingOmitted: number;
        offenseOmitted: number;
        defenseOmitted: number;
        defensePairs: number;
        defenseTruncated: boolean;
    }>;
}>;
