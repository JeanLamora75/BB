import { SearchBudget, type TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
import type { DestinationEntry } from './macro-actions.js';
export type OpeningIntent = Readonly<{
    kind: 'allied-clearance' | 'block-opening' | 'blitz-opening';
    first: MoveMacro | CombatMacro;
    holder: number;
    side: TacticalView['side'];
    half: number;
    turn: number;
    laneCell: number;
    obstacle: number;
    conditional: true;
}>;
export declare function offensiveOpenings(view: TacticalView, actions: readonly MacroAction[], combat: readonly CombatMacro[], entries: readonly DestinationEntry[], limit?: number): Readonly<{
    intents: readonly Readonly<{
        kind: "allied-clearance" | "block-opening" | "blitz-opening";
        first: MoveMacro | CombatMacro;
        holder: number;
        side: TacticalView["side"];
        half: number;
        turn: number;
        laneCell: number;
        obstacle: number;
        conditional: true;
    }>[];
    prepared: readonly Readonly<{
        plan: import("./collective-plan.js").PlanProgress;
        preparation: DestinationEntry;
        obstacle: number | null;
        laneCell: number;
        diceGain: number;
        conditional: true;
    }>[];
    diagnostics: Readonly<{
        omitted: number;
        preparedOmitted: number;
        coverage: "supplied-actions-only";
    }>;
}>;
export declare function exploitOpening(view: TacticalView, intent: OpeningIntent, budget: SearchBudget): Readonly<{
    paths: readonly never[];
    expanded: 0;
    truncated: false;
    available: false;
}> | Readonly<{
    paths: readonly import("../paths.js").Path[];
    expanded: number;
    truncated: boolean;
    available: true;
}>;
