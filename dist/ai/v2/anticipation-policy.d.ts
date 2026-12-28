import type { EvaluatedNode, ValueInterval } from './anticipation-evaluation.js';
import type { MacroAction } from './macro-actions.js';
export type PolicyChoice = Readonly<{
    action: MacroAction | null;
    reason: 'dominance' | 'midpoint-fallback' | 'end-turn-fallback' | 'defer';
    certifiedWithinModel: boolean;
    interval: ValueInterval | null;
    advantageOverEnd: ValueInterval | null;
}>;
export declare function chooseAnticipationPolicy(node: EvaluatedNode, bounds: ValueInterval): PolicyChoice;
export declare function compareAnticipationStrategies(node: EvaluatedNode, bounds: ValueInterval): Readonly<{
    choice: Readonly<{
        action: MacroAction | null;
        reason: "dominance" | "midpoint-fallback" | "end-turn-fallback" | "defer";
        certifiedWithinModel: boolean;
        interval: ValueInterval | null;
        advantageOverEnd: ValueInterval | null;
    }>;
    alternatives: readonly Readonly<{
        action: MacroAction;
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
