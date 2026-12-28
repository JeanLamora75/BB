import { type ComputationBudget, type ComputationCounts } from './computation-budget.js';
export declare function activationAllowance(parent: ComputationBudget, eligibleActors: number, urgent?: boolean): ComputationCounts;
export declare function viableActivationAllowance(parent: ComputationBudget, eligibleActors: number, urgent?: boolean): ComputationCounts;
import { type TacticalView } from '../paths.js';
export declare function sportingUrgency(view: TacticalView): boolean;
export declare function protectedActivationAllowance(parent: ComputationBudget, eligibleActors: number, urgent?: boolean, retry?: boolean): ComputationCounts;
