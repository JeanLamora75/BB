import type { TacticalView } from '../paths.js';
import { type MacroAction, type CollectiveResource } from './macro-actions.js';
import { type PlanProgress } from './collective-plan.js';
export type ReservationKey = Readonly<{
    kind: 'actor';
    player: number;
} | {
    kind: 'cell' | 'corridor';
    cell: number;
} | {
    kind: 'resource';
    resource: CollectiveResource;
}>;
export type Reservation = Readonly<{
    plan: string;
    task: string;
    actor: number;
    key: ReservationKey;
}>;
export type CorridorRequest = Readonly<{
    plan: string;
    task: string;
    cells: readonly number[];
}>;
export type ReservationConflict = Readonly<{
    requested: Reservation;
    existing: Reservation;
}>;
export declare function buildCollectiveReservations(view: TacticalView, plans: readonly PlanProgress[], corridors?: readonly CorridorRequest[]): Readonly<{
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
        key: ReservationKey;
    }>[];
    conflicts: readonly Readonly<{
        requested: Reservation;
        existing: Reservation;
    }>[];
}>;
export type ReservationDecision = Readonly<{
    status: 'clear' | 'conflict' | 'preempt' | 'invalid';
    conflicts: readonly Reservation[];
    affectedPlans: readonly string[];
    reason: string;
}>;
export declare function assessReservationConflict(view: TacticalView, action: MacroAction, reservations: readonly Reservation[], owner?: Readonly<{
    plan: string;
    task: string;
}>, override?: 'sporting-priority'): ReservationDecision;
