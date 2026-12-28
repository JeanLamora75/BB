import { DecisionPathCache } from './path-cache.js';
import { type TacticalView, type Path, SearchBudget } from '../paths.js';
export type TransferDecision = ({
    kind: 'pass';
} | {
    kind: 'handoff';
}) & {
    intention: 'ADVANCE_BALL';
    player: number;
    target: number;
    success: number;
    advance: number;
    projectedGain?: number;
    flankGain?: number;
};
export declare function chooseTransfer(v: TacticalView, budget: SearchBudget, direct?: Path, preferredReceiver?: number, allowRedistribution?: boolean): TransferDecision | null;
export declare function chooseReceiverPreparation(v: TacticalView, budget: SearchBudget, direct?: Path, cache?: DecisionPathCache): {
    path: Path;
    transfer: TransferDecision;
} | null;
