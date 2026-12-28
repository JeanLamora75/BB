import { type TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
export declare function defensiveBand(y: number): 'upper-wing' | 'center' | 'lower-wing';
export declare function defensiveScreens(view: TacticalView, actions: readonly MacroAction[], limit?: number): Readonly<{
    intents: readonly Readonly<{
        action: MoveMacro;
        roles: readonly ("screen" | "redistribute" | "deep-cover" | "wing-cover" | "reinforce")[];
        gained: readonly number[];
        lost: readonly number[];
        reinforced: readonly number[];
        weakened: readonly number[];
        deepGain: number;
        pressureGain: number;
        lostReceivers: readonly number[];
        conditional: true;
    }>[];
    diagnostics: Readonly<{
        checked: number;
        truncated: boolean;
        searchTruncated: boolean;
        coverage: "geometric-envelope-only";
    }>;
}>;
