import { SearchBudget, type Path, type TacticalView } from '../paths.js';
export type BreachTarget = Readonly<{
    target: number;
    cell: number;
    releasedCells: readonly number[];
    coverageReduction: number;
    adjacentToCarrier: boolean;
}>;
export declare function analyzeBreaches(view: TacticalView, budget: SearchBudget): readonly BreachTarget[];
import { DecisionPathCache } from './path-cache.js';
export type BreachAttack = {
    kind: 'block';
    intention: 'OPEN_BREACH';
    player: number;
    target: number;
    success: number;
    turnover: number;
} | {
    kind: 'blitz';
    intention: 'OPEN_BREACH';
    path: Path;
    target: number;
    success: number;
    turnover: number;
};
export declare function chooseBreachAttack(view: TacticalView, budget: SearchBudget, baseline: number, minimum: number, maximum: number, cache?: DecisionPathCache, preferred?: {
    attacker: number;
    target: number;
}): BreachAttack | undefined;
export type BreachSupport = Readonly<{
    path: Path;
    attacker: number;
    target: number;
    gain: number;
}>;
export declare function chooseBreachSupport(view: TacticalView, budget: SearchBudget, baseline: number, minimum: number, maximum: number, cache?: DecisionPathCache): BreachSupport | undefined;
