import type { ComputationBudget } from './computation-budget.js';
import { type BlockPlan } from '../../match/block.js';
import { type TacticalView } from '../paths.js';
import { type TerminalMacro } from './macro-actions.js';
import type { buildDestinationPool } from './destination-pool.js';
export type CombatMacro = Extract<TerminalMacro, {
    kind: 'block' | 'blitz';
}> & Readonly<{
    plan: BlockPlan;
    terminalGfi: number | null;
    terminalGfiSuccessWithoutReroll: number;
}>;
export declare function generateCombatMacros(view: TacticalView, pool: ReturnType<typeof buildDestinationPool>, limit?: number, ledger?: ComputationBudget, actorId?: number): Readonly<{
    actions: readonly CombatMacro[];
    diagnostics: Readonly<{
        context: import("./macro-actions.js").MacroContext;
        blitzAvailable: boolean;
        rejected: number;
        generationOmitted: number;
        generationTruncated: boolean;
        searchTruncated: boolean;
        selectionTruncated: boolean;
    }>;
}>;
