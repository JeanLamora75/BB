import type { ComputationBudget } from './computation-budget.js';
import { type Path, type TacticalView } from '../paths.js';
import type { buildDestinationPool } from './destination-pool.js';
export type DestinationEntry = ReturnType<typeof buildDestinationPool>['entries'][number];
export type CollectiveResource = 'blitz' | 'pass' | 'handoff' | 'foul';
export type MacroMovement = Readonly<{
    player: number;
    path: Path;
    movementCost: number;
    movementSuccess: number;
    destination: DestinationEntry | null;
    searchTruncated: boolean;
}>;
export type MoveMacro = MacroMovement & Readonly<{
    kind: 'move';
    terminalCost: 0;
    resource: null;
    outcomes: readonly ('stand' | 'recover' | 'touchdown')[];
}>;
export type TerminalMacro = MacroMovement & Readonly<({
    kind: 'block';
    resource: null;
    terminalCost: 0;
} | {
    kind: 'blitz';
    resource: 'blitz';
    terminalCost: 1;
} | {
    kind: 'pass';
    resource: 'pass';
    terminalCost: 0;
} | {
    kind: 'handoff';
    resource: 'handoff';
    terminalCost: 0;
} | {
    kind: 'foul';
    resource: 'foul';
    terminalCost: 0;
}) & {
    target: number;
}>;
export type EndTurnMacro = Readonly<{
    kind: 'end-turn';
    reason: 'choice' | 'turnover';
}>;
export type MacroAction = MoveMacro | TerminalMacro | EndTurnMacro;
export type MacroContext = 'normal' | 'turnover' | 'blocked' | 'activation-open' | 'special-phase';
export declare function macroContext(view: TacticalView): MacroContext;
export declare function validMacroPath(view: TacticalView, path: Path, allowEmpty?: boolean): boolean;
export declare function generateMovementMacros(view: TacticalView, pool: ReturnType<typeof buildDestinationPool>, ledger?: ComputationBudget): Readonly<{
    actions: readonly MacroAction[];
    diagnostics: Readonly<{
        context: MacroContext;
        rejected: number;
        generationTruncated: boolean;
        searchTruncated: boolean;
        selectionTruncated: boolean;
        unknownCells: number;
    }>;
}>;
