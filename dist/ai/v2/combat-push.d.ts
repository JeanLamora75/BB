import type { ComputationBudget } from './computation-budget.js';
import { type PushPlayer, type PushPlan } from '../../match/push.js';
import type { TacticalView } from '../paths.js';
export declare function enumerateCombatPushes(players: readonly PushPlayer[], attacker: number, defender: number, looseBall: number | null, carrier: number | null, limit?: number, ledger?: ComputationBudget): Readonly<{
    alternatives: readonly {
        choices: readonly number[];
        follow: boolean;
        plan: PushPlan;
    }[];
    checks: number;
    truncated: false;
}> | {
    alternatives: {
        choices: readonly number[];
        follow: boolean;
        plan: PushPlan;
    }[];
    checks: number;
    truncated: boolean;
};
export declare function combatPushAlternatives(view: TacticalView, attacker: number, defender: number, limit?: number, ledger?: ComputationBudget): Readonly<{
    alternatives: readonly Readonly<{
        chainLength: number;
        exits: readonly (readonly number[])[];
        vacatedTarget: boolean;
        targetDepthChange: number | null;
        carrierDisplacement: import("../../match/push.js").PushStep | null;
        ballResolutionRequired: boolean;
        conditional: true;
        choices: readonly number[];
        follow: boolean;
        plan: PushPlan;
    }>[];
    coverage: "push-geometry-only";
    checks: number;
    truncated: boolean;
}> | {
    alternatives: never[];
    checks: number;
    truncated: boolean;
    coverage: "unresolved-ball";
};
