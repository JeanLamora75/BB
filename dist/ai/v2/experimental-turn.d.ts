import type { Drive } from '../../match/drive.js';
import { type MatchContext, type TacticalView } from '../paths.js';
import { type ExperimentalState, type ExperimentalLimits } from './experimental-controller.js';
import { type PlanProgress } from './collective-plan.js';
import type { CombatPolicyEvent } from './combat-policy.js';
export declare function retainActivePlans(plans: readonly PlanProgress[], after: TacticalView): Readonly<{
    plan: import("./collective-plan.js").CollectivePlan;
    tasks: readonly import("./collective-plan.js").TaskProgress[];
    state: "active" | "completed" | "abandoned";
    reason: string | null;
}>[];
export declare function playExperimentalTurn(d: Drive, context: () => MatchContext, initial: ExperimentalState, limits: ExperimentalLimits, maxActions?: number): Readonly<{
    state: Readonly<{
        driveId: string;
        memory: import("./offensive-context.js").OffensiveMemory | null;
        plans: readonly PlanProgress[];
    }>;
    actions: number;
    reason: string;
    combatBudgetRefusals: number;
    projectionEvents: Readonly<Partial<Record<CombatPolicyEvent, number>>>;
    executionEvents: Readonly<Partial<Record<CombatPolicyEvent, number>>>;
    participation: Readonly<{
        eligible: number;
        activated: number;
        useful: number;
        ratio: number | null;
        usefulRatio: number | null;
        interrupted: boolean;
        withoutProgress: number;
    }> | null;
    budget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }>;
    remainingEligible: number;
}>;
