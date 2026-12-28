import { type Side } from '../../index.js';
import { type TacticalView } from '../paths.js';
import { type CollectiveResource, type MacroAction } from './macro-actions.js';
export type CollectiveObjective = 'score' | 'recover' | 'open-lane' | 'protect' | 'transfer' | 'prevent-score';
export type CollectiveRole = 'carrier' | 'block-support' | 'opener' | 'protector' | 'receiver' | 'screen' | 'pressure' | 'coverage' | 'recovery';
export type TaskCondition = Readonly<{
    kind: 'actor-at';
    player: number;
    cell: number;
} | {
    kind: 'cell-free';
    cell: number;
} | {
    kind: 'ball-held';
    player: number;
} | {
    kind: 'ball-loose';
} | {
    kind: 'resource-available';
    resource: CollectiveResource;
} | {
    kind: 'actor-eligible';
    player: number;
}>;
export type CollectiveTask = Readonly<{
    id: string;
    actor: number;
    role: CollectiveRole;
    dependsOn: readonly string[];
    conditions: readonly TaskCondition[];
    destination: number | null;
    resource: CollectiveResource | null;
    actionKind?: Exclude<MacroAction['kind'], 'end-turn'>;
    target?: number;
}>;
export type CollectivePlan = Readonly<{
    id: string;
    side: Side;
    half: number;
    turn: number;
    objective: CollectiveObjective;
    primary: number;
    tasks: readonly CollectiveTask[];
}>;
export type TaskState = 'pending' | 'ready' | 'completed' | 'failed' | 'cancelled';
export type TaskProgress = Readonly<{
    id: string;
    state: TaskState;
    reason: string | null;
}>;
export type PlanProgress = Readonly<{
    plan: CollectivePlan;
    tasks: readonly TaskProgress[];
    state: 'active' | 'completed' | 'abandoned';
    reason: string | null;
}>;
export declare function createCollectivePlan(plan: CollectivePlan): PlanProgress;
export declare function conditionMet(view: TacticalView, c: TaskCondition): boolean;
export declare function refreshCollectivePlan(progress: PlanProgress, view: TacticalView): PlanProgress;
export declare function abandonCollectivePlan(progress: PlanProgress, reason: string): PlanProgress;
export declare function recordCollectiveTask(progress: PlanProgress, id: string, action: MacroAction, success: boolean): PlanProgress;
