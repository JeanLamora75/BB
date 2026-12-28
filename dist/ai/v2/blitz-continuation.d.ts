import { SearchBudget, type TacticalView } from '../paths.js';
export declare function blitzContinuation(view: TacticalView, budget: SearchBudget): Readonly<{
    available: boolean;
    finishAllowed: boolean;
    remaining: null;
    paths: never[];
    expanded: number;
    truncated: boolean;
}> | Readonly<{
    available: true;
    finishAllowed: true;
    remaining: number;
    paths: readonly Readonly<{
        path: Readonly<{
            steps: readonly Readonly<{
                kind: "stand";
            } | {
                kind: "step" | "leap";
                to: number;
            }>[];
            player: number;
            destination: number;
            spent: number;
            success: number;
            hasBall: boolean;
        }>;
        additionalCost: number;
        roles: readonly string[];
        conditional: true;
    }>[];
    expanded: number;
    truncated: boolean;
}>;
