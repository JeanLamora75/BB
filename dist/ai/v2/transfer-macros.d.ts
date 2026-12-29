import type { ComputationBudget } from './computation-budget.js';
import { type PassRange } from '../../match/pass.js';
import { type TacticalView } from '../paths.js';
import { type TerminalMacro } from './macro-actions.js';
import type { buildDestinationPool } from './destination-pool.js';
export type TransferMacro = Extract<TerminalMacro, {
    kind: 'pass' | 'handoff';
}> & Readonly<{
    range: PassRange | null;
    passThreshold: number | null;
    interceptors: readonly number[];
    receiverZones: number;
    receiverActivated: boolean;
    recoveredBall: boolean;
}>;
export declare function generateTransferMacros(view: TacticalView, pool: ReturnType<typeof buildDestinationPool>, limit?: number, ledger?: ComputationBudget, actorId?: number): Readonly<{
    actions: readonly TransferMacro[];
    diagnostics: Readonly<{
        context: import("./macro-actions.js").MacroContext;
        passAvailable: boolean;
        handoffAvailable: boolean;
        rejected: number;
        generationOmitted: number;
        generationTruncated: boolean;
        searchTruncated: boolean;
        selectionTruncated: boolean;
        passChartQualified: false;
    }>;
}>;
