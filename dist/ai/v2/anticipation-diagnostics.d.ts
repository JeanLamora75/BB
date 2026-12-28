import type { DecisionNode, Leaf } from './anticipation-tree.js';
import type { EvaluatedNode, ValueInterval } from './anticipation-evaluation.js';
export declare function anticipationDiagnostics(root: DecisionNode | Leaf, evaluation: EvaluatedNode, bounds: ValueInterval): Readonly<{
    comparison: Readonly<{
        choice: Readonly<{
            action: import("./macro-actions.js").MacroAction | null;
            reason: "dominance" | "midpoint-fallback" | "end-turn-fallback" | "defer";
            certifiedWithinModel: boolean;
            interval: ValueInterval | null;
            advantageOverEnd: ValueInterval | null;
        }>;
        alternatives: readonly Readonly<{
            action: import("./macro-actions.js").MacroAction;
            interval: Readonly<{
                lower: number;
                upper: number;
            }>;
            midpoint: number;
            width: number;
            dominated: boolean;
        }>[];
        calibrated: false;
        scope: "generated-actions-only";
    }>;
    strategies: readonly Readonly<{
        admission: "admitted" | "combat-budget-refused";
        coverage: Readonly<Readonly<{
            lower: number;
            upper: number;
        }>>;
        rootOmittedProbability: number;
        frontierOmittedProbability: number;
        drawOmittedProbability: number;
        pendingProbability: number;
        action: import("./macro-actions.js").MacroAction;
        interval: Readonly<{
            lower: number;
            upper: number;
        }>;
        midpoint: number;
        width: number;
        dominated: boolean;
    }>[];
    tree: Readonly<{
        decisions: number;
        chances: number;
        leaves: number;
        omittedActions: number;
        incompleteGenerations: number;
        maxDepth: number;
        combatBudgetRefusals: number;
        leafReasons: Readonly<Record<string, number>>;
    }>;
}>;
