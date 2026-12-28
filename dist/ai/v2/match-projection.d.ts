import type { CombatPolicy } from './combat-policy.js';
import type { Drive } from '../../match/drive.js';
import { TurnClock } from '../../match/rules.js';
import type { MatchContext } from '../paths.js';
import { type MacroAction } from './macro-actions.js';
import { executeMacro } from './macro-executor.js';
import { exploreProjection, type ProjectionLimits } from './projection-search.js';
export declare function combatProjectionQualified(kind: MacroAction['kind'], cap: CombatPolicy['combatCap'], allowance: {
    paths: number;
    checks: number;
    candidates: number;
}): boolean;
type ProjectedOutcome = Readonly<{
    combatBudgetQualified: boolean;
    continuation: ProjectedContinuation | null;
    execution: ReturnType<typeof executeMacro>;
    view: ReturnType<Drive['tacticalView']> & {
        match: MatchContext;
    };
    matchContext: MatchContext;
    settled: boolean;
    phase: TurnClock['phase'];
    active: TurnClock['active'];
    matchTerminal: boolean;
    scoreIncludesDriveTouchdown: boolean;
    rerolls: readonly number[];
    bribes: readonly number[];
    events: ReturnType<Drive['events']>;
}>;
declare function projectMatchActionInternal(source: Drive, action: MacroAction, limits: ProjectionLimits, match: MatchContext, capture?: (fork: Drive, match: MatchContext, policy?: CombatPolicy) => ProjectedContinuation, policy?: CombatPolicy): ReturnType<typeof exploreProjection<ProjectedOutcome>> & Readonly<{
    admission: 'admitted' | 'combat-budget-refused';
}>;
/** Opaque continuation: no mutable Drive or scripted RNG escapes. */
export type ProjectedContinuation = Readonly<{
    context: () => MatchContext;
    view: () => ReturnType<Drive['tacticalView']>;
    project: (action: MacroAction, limits: ProjectionLimits) => ReturnType<typeof projectMatchActionInternal>;
}>;
export declare function projectMatchAction(source: Drive, action: MacroAction, limits: ProjectionLimits, match: MatchContext, policy?: CombatPolicy): Readonly<{
    outcomes: readonly {
        probability: number;
        result: Readonly<{
            combatBudgetQualified: boolean;
            continuation: ProjectedContinuation | null;
            execution: ReturnType<typeof executeMacro>;
            view: ReturnType<Drive["tacticalView"]> & {
                match: MatchContext;
            };
            matchContext: MatchContext;
            settled: boolean;
            phase: TurnClock["phase"];
            active: TurnClock["active"];
            matchTerminal: boolean;
            scoreIncludesDriveTouchdown: boolean;
            rerolls: readonly number[];
            bribes: readonly number[];
            events: ReturnType<Drive["events"]>;
        }>;
    }[];
    replays: number;
    draws: number;
    completedMass: number;
    omittedMass: number;
    frontierOmittedMass: number;
    drawOmittedMass: number;
    pendingMass: number;
    complete: boolean;
}> & Readonly<{
    admission: "admitted" | "combat-budget-refused";
}>;
export declare function projectContinuableAction(source: Drive, action: MacroAction, limits: ProjectionLimits, match: MatchContext, policy?: CombatPolicy): Readonly<{
    outcomes: readonly {
        probability: number;
        result: Readonly<{
            combatBudgetQualified: boolean;
            continuation: ProjectedContinuation | null;
            execution: ReturnType<typeof executeMacro>;
            view: ReturnType<Drive["tacticalView"]> & {
                match: MatchContext;
            };
            matchContext: MatchContext;
            settled: boolean;
            phase: TurnClock["phase"];
            active: TurnClock["active"];
            matchTerminal: boolean;
            scoreIncludesDriveTouchdown: boolean;
            rerolls: readonly number[];
            bribes: readonly number[];
            events: ReturnType<Drive["events"]>;
        }>;
    }[];
    replays: number;
    draws: number;
    completedMass: number;
    omittedMass: number;
    frontierOmittedMass: number;
    drawOmittedMass: number;
    pendingMass: number;
    complete: boolean;
}> & Readonly<{
    admission: "admitted" | "combat-budget-refused";
}>;
export {};
