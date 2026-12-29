import type { CombatPolicy } from './combat-policy.js';
import type { Drive } from '../../match/drive.js';
import type { MatchContext, TacticalView } from '../paths.js';
import type { MacroAction } from './macro-actions.js';
import { projectContinuableAction } from './match-projection.js';
import type { ProjectionLimits } from './projection-search.js';
type Projection = ReturnType<typeof projectContinuableAction>;
export type AnticipationOutcome = Projection['outcomes'][number]['result'];
export type LeafReason = 'horizon' | 'terminal' | 'unresolved' | 'budget' | 'no-actions';
export type Leaf = Readonly<{
    kind: 'leaf';
    reason: LeafReason;
    mass: number;
    depth: number;
    outcome: AnticipationOutcome | null;
}>;
export type ChanceNode = Readonly<{
    kind: 'chance';
    admission?: Projection['admission'];
    action: MacroAction;
    mass: number;
    depth: number;
    branches: readonly Readonly<{
        probability: number;
        node: DecisionNode | Leaf;
    }>[];
    omittedMass: number;
    frontierOmittedMass: number;
    drawOmittedMass: number;
    pendingMass: number;
}>;
export type DecisionNode = Readonly<{
    kind: 'decision';
    mass: number;
    depth: number;
    alternatives: readonly ChanceNode[];
    omittedActions: number;
    generationIncomplete?: boolean;
}>;
export type TreeLimits = Readonly<{
    depth: number;
    nodes: number;
    replays: number;
    draws?: number;
    perAction: ProjectionLimits;
    width?: number;
    continuations?: number;
    adaptive?: boolean;
    minContinuationProbability?: number;
}>;
export type CandidateBatch = Readonly<{
    actions: readonly MacroAction[];
    incomplete: boolean;
}>;
export type ContinuationActions = (view: TacticalView, depth: number, outcome: AnticipationOutcome, previous: MacroAction) => readonly MacroAction[] | CandidateBatch;
export declare function selectAnticipationActions(input: readonly MacroAction[], width: number): MacroAction[];
export declare function mergeTerminalOutcomes(outcomes: Projection['outcomes']): {
    probability: number;
    result: AnticipationOutcome;
}[];
export declare function buildAnticipationTree(source: Drive, match: MatchContext, actions: readonly MacroAction[] | CandidateBatch, nextActions: ContinuationActions, limits: TreeLimits, policy?: CombatPolicy): Readonly<{
    root: Readonly<{
        kind: "leaf";
        reason: LeafReason;
        mass: number;
        depth: number;
        outcome: AnticipationOutcome | null;
    }> | Readonly<{
        kind: "decision";
        mass: number;
        depth: number;
        alternatives: readonly ChanceNode[];
        omittedActions: number;
        generationIncomplete?: boolean;
    }>;
    usage: Readonly<{
        expandedNodes: number;
        replays: number;
        draws: number;
        continuationsSkipped: number;
        mergedOutcomes: number;
        combatBudgetRefusals: number;
    }>;
    reference: import("../../index.js").Side;
}>;
export {};
