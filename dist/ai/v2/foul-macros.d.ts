import type { ComputationBudget } from './computation-budget.js';
import { type TacticalView } from '../paths.js';
import { type TerminalMacro } from './macro-actions.js';
import type { buildDestinationPool } from './destination-pool.js';
export declare function macroResources(view: TacticalView, bribes?: readonly [number, number]): Readonly<{
    blitz: boolean;
    pass: boolean;
    handoff: boolean;
    foul: boolean;
    teamReroll: boolean;
    bribes: number | null;
}>;
export type FoulMacro = Extract<TerminalMacro, {
    kind: 'foul';
}> & Readonly<{
    offensive: readonly number[];
    defensive: readonly number[];
    armor: number;
    armorBreakWithoutReroll: number;
    detectionWithoutBribe: number;
    targetStatus: 'prone' | 'stunned';
    bribes: number | null;
}>;
export declare function generateFoulMacros(view: TacticalView, pool: ReturnType<typeof buildDestinationPool>, bribes?: readonly [number, number], limit?: number, ledger?: ComputationBudget, actorId?: number): Readonly<{
    actions: readonly FoulMacro[];
    diagnostics: Readonly<{
        context: import("./macro-actions.js").MacroContext;
        resources: Readonly<{
            blitz: boolean;
            pass: boolean;
            handoff: boolean;
            foul: boolean;
            teamReroll: boolean;
            bribes: number | null;
        }>;
        rejected: number;
        generationOmitted: number;
        generationTruncated: boolean;
        searchTruncated: boolean;
        selectionTruncated: boolean;
    }>;
}>;
