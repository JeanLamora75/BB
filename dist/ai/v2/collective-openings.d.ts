import type { ComputationBudget } from './computation-budget.js';
import { type TacticalView } from '../paths.js';
import { type DestinationEntry } from './macro-actions.js';
import { type PlanProgress } from './collective-plan.js';
export type OpeningCandidate = Readonly<{
    plan: PlanProgress;
    preparation: DestinationEntry;
    obstacle: number | null;
    laneCell: number;
    diceGain: number;
    conditional: true;
}>;
export declare function generateCollectiveOpenings(view: TacticalView, entries: readonly DestinationEntry[], limit?: number, ledger?: ComputationBudget): Readonly<{
    candidates: readonly Readonly<{
        plan: PlanProgress;
        preparation: DestinationEntry;
        obstacle: number | null;
        laneCell: number;
        diceGain: number;
        conditional: true;
    }>[];
    omitted: number;
}>;
