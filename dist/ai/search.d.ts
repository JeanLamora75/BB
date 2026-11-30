import type { Drive } from '../match/drive.js';
import { AI_CONFIG, SearchBudget, type TacticalView, type MatchContext } from './paths.js';
import { type Decision, type TurnResult } from './policy-a.js';
export type Level = keyof typeof AI_CONFIG;
export type SearchReport = {
    decision: Decision;
    sequence: readonly Decision[];
    value: number;
    expanded: number;
    depthReached: number;
    projections: number;
};
export declare function projectMove(v: TacticalView, d: Extract<Decision, {
    kind: 'move';
}>): TacticalView;
export declare function search(level: Level, v: TacticalView, budget: SearchBudget): SearchReport;
export declare function playTurnLevel(d: Drive, level: Level, budget?: SearchBudget): TurnResult;
/** Diagnostic séparé du journal réglementaire. Les séquences sont hypothétiques,
 * sauf leur première décision, effectivement sélectionnée par le contrôleur. */
export type DecisionDiagnostic = {
    readonly selected: Decision['kind'];
    readonly player: number | null;
    readonly target: number | null;
    readonly destination: number | null;
    readonly value: number;
    readonly ballBefore?: TacticalView['ball'];
    readonly origin?: number | null;
    readonly hypotheticalSequence: readonly Decision['kind'][];
    readonly expanded: number;
    readonly depthReached: number;
    readonly projections: number;
    readonly remainingBefore: number;
    readonly remainingAfter: number;
    readonly budgetStop: boolean;
    readonly fallback?: {
        readonly selected: Decision['kind'];
        readonly player: number | null;
        readonly destination: number | null;
        readonly value: number;
        readonly expanded: number;
        readonly examined: readonly number[];
    };
};
export type TurnDiagnostic = {
    readonly level: Level;
    readonly side: ReturnType<Drive['tacticalView']>['side'];
    readonly bonus: boolean;
    readonly budgetLimit: number;
    readonly budgetBefore: number;
    readonly budgetAfter: number;
    readonly expanded: number;
    readonly depthReached: number;
    readonly projections: number;
    readonly decisions: readonly DecisionDiagnostic[];
    readonly actions: number | null;
    readonly ended: boolean;
    readonly reason: TurnResult['reason'] | 'exception';
    readonly fallbackExpanded: number;
    readonly fallbackDecisions: number;
    readonly fallbackExamined: readonly number[];
    readonly error: string | null;
    readonly budgetExhausted: boolean;
    readonly budgetStops: number;
};
/** Preserve the executor and decision policy; observe only their existing outputs. */
export declare function diagnoseTurn(d: Drive, level: Level, budget?: SearchBudget, match?: MatchContext): TurnDiagnostic;
