import type { ComputationBudget } from './computation-budget.js';
import { SearchBudget, type TacticalView, type PathResult } from '../paths.js';
export declare class DecisionPathCache {
    private readonly ledger?;
    constructor(ledger?: ComputationBudget | undefined);
    private readonly entries;
    private missCount;
    private hitCount;
    private savedCount;
    get misses(): number;
    get hits(): number;
    get savedExpansions(): number;
    search(view: TacticalView, id: number, budget: SearchBudget, conservative?: boolean, orientation?: 'objective' | 'local' | 'support', targets?: readonly number[]): PathResult;
}
