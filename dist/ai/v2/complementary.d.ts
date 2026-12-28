import { type TacticalView, type SearchBudget } from '../paths.js';
import { type DefensiveDecision } from './defense.js';
export declare function numericalBalance(view: TacticalView): number;
export declare function attritionTargetValue(view: TacticalView, target: TacticalView['players'][number]): number;
export declare function chooseAttritionBlock(view: TacticalView, budget: SearchBudget): Extract<DefensiveDecision, {
    kind: 'block';
}> | undefined;
export declare function chooseReposition(view: TacticalView, budget: SearchBudget): Extract<DefensiveDecision, {
    kind: 'move';
}> | undefined;
export declare function chooseAttritionSupport(view: TacticalView, budget: SearchBudget): Extract<DefensiveDecision, {
    kind: 'move';
}> | undefined;
