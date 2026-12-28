import { type TacticalView } from '../paths.js';
import { type MacroAction } from './macro-actions.js';
import { type PlanProgress, type CollectiveTask } from './collective-plan.js';
import { assessReservationConflict } from './collective-reservations.js';
export declare function matchesTask(t: CollectiveTask, a: MacroAction): boolean;
export declare function reviseCollectivePlans(view: TacticalView, plans: readonly PlanProgress[], actions: readonly MacroAction[], limit?: number): Readonly<{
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
        reservation: ReturnType<typeof assessReservationConflict>;
    }[];
    omitted: number;
    actorsSelected: number;
}>;
export declare function releasePreemptedPlans(plans: readonly PlanProgress[], decision: ReturnType<typeof assessReservationConflict>): readonly Readonly<{
    plan: import("./collective-plan.js").CollectivePlan;
    tasks: readonly import("./collective-plan.js").TaskProgress[];
    state: "active" | "completed" | "abandoned";
    reason: string | null;
}>[];
export type TurnObservation = Readonly<{
    side: TacticalView['side'];
    half: number;
    turn: number;
    eligibleActors: readonly number[];
    activatedActors: readonly number[];
    usefulActors: readonly number[];
    bestDepth: number | null;
    withoutProgress: number;
    interrupted: boolean;
}>;
export declare function startTurnObservation(view: TacticalView): TurnObservation;
export declare function observeActivation(previous: TurnObservation, after: TacticalView, actor: number, useful: boolean): TurnObservation;
export declare function participation(o: TurnObservation): Readonly<{
    eligible: number;
    activated: number;
    useful: number;
    ratio: number | null;
    usefulRatio: number | null;
    interrupted: boolean;
    withoutProgress: number;
}>;
