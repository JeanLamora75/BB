import type { MacroAction } from './macro-actions.js';
import type { evaluateSportingState } from './sporting-evaluation.js';
type StateValue = Pick<ReturnType<typeof evaluateSportingState>, 'reference' | 'value' | 'teams'>;
export type SportingOutcome = Readonly<{
    probability: number;
    evaluation: StateValue | null;
}>;
export type ActionConsequences = Readonly<{
    action: MacroAction;
    outcomes: readonly SportingOutcome[];
}>;
export declare function evaluateConsequences(baseline: StateValue, input: ActionConsequences): Readonly<{
    action: MacroAction;
    reference: import("../../index.js").Side;
    expected: number | null;
    delta: number | null;
    complete: boolean;
    suppliedMass: number;
    valuedMass: number;
    omittedMass: number;
    unvaluedMass: number;
    weightedKnownContribution: number;
    conditionalKnownMean: number | null;
    worstKnown: number | null;
    bestKnown: number | null;
}>;
export declare function compareConsequences(baseline: StateValue, inputs: readonly ActionConsequences[]): Readonly<{
    evaluations: readonly Readonly<{
        action: MacroAction;
        reference: import("../../index.js").Side;
        expected: number | null;
        delta: number | null;
        complete: boolean;
        suppliedMass: number;
        valuedMass: number;
        omittedMass: number;
        unvaluedMass: number;
        weightedKnownContribution: number;
        conditionalKnownMean: number | null;
        worstKnown: number | null;
        bestKnown: number | null;
    }>[];
    rankedComplete: readonly Readonly<{
        action: MacroAction;
        reference: import("../../index.js").Side;
        expected: number | null;
        delta: number | null;
        complete: boolean;
        suppliedMass: number;
        valuedMass: number;
        omittedMass: number;
        unvaluedMass: number;
        weightedKnownContribution: number;
        conditionalKnownMean: number | null;
        worstKnown: number | null;
        bestKnown: number | null;
    }>[];
    endTurn: Readonly<{
        action: MacroAction;
        reference: import("../../index.js").Side;
        expected: number | null;
        delta: number | null;
        complete: boolean;
        suppliedMass: number;
        valuedMass: number;
        omittedMass: number;
        unvaluedMass: number;
        weightedKnownContribution: number;
        conditionalKnownMean: number | null;
        worstKnown: number | null;
        bestKnown: number | null;
    }> | null | undefined;
    comparisons: readonly Readonly<{
        evaluation: Readonly<{
            action: MacroAction;
            reference: import("../../index.js").Side;
            expected: number | null;
            delta: number | null;
            complete: boolean;
            suppliedMass: number;
            valuedMass: number;
            omittedMass: number;
            unvaluedMass: number;
            weightedKnownContribution: number;
            conditionalKnownMean: number | null;
            worstKnown: number | null;
            bestKnown: number | null;
        }>;
        advantageOverEndTurn: number | null;
    }>[];
    complete: boolean;
    best: Readonly<{
        action: MacroAction;
        reference: import("../../index.js").Side;
        expected: number | null;
        delta: number | null;
        complete: boolean;
        suppliedMass: number;
        valuedMass: number;
        omittedMass: number;
        unvaluedMass: number;
        weightedKnownContribution: number;
        conditionalKnownMean: number | null;
        worstKnown: number | null;
        bestKnown: number | null;
    }> | null;
    unranked: number;
}>;
export {};
