import type { ComputationBudget } from './computation-budget.js';
import { type TacticalView } from '../paths.js';
import { type DestinationEntry } from './macro-actions.js';
import { type PlanProgress } from './collective-plan.js';
export type OffensiveCandidate = Readonly<{
    plan: PlanProgress;
    first: DestinationEntry;
    kind: 'mobile-protection' | 'receiver-transfer';
    geometricGain: number;
    conditional: true;
}>;
export declare function generateCollectiveOffense(view: TacticalView, entries: readonly DestinationEntry[], limit?: number, ledger?: ComputationBudget): Readonly<{
    candidates: readonly Readonly<{
        plan: PlanProgress;
        first: DestinationEntry;
        kind: "mobile-protection" | "receiver-transfer";
        geometricGain: number;
        conditional: true;
    }>[];
    omitted: number;
}>;
