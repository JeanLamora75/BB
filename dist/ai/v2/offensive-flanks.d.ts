import { type TacticalView } from '../paths.js';
import { type ProgressIntent } from './offensive-progress.js';
import { type Lane } from './corridor-map.js';
import type { MacroAction } from './macro-actions.js';
export declare function offensiveLane(y: number): Lane;
export type FlankIntent = Readonly<{
    progress: ProgressIntent;
    roles: readonly ('switch-axis' | 'wing-progress' | 'lateral-detour' | 'retreat-detour')[];
    from: Lane;
    to: Lane;
    pressureBefore: number;
    pressureAfter: number;
    forwardOpenBefore: number;
    forwardOpenAfter: number;
    openDepthBefore: number;
    openDepthAfter: number;
    conditional: true;
}>;
export declare function offensiveFlanks(view: TacticalView, actions: readonly MacroAction[], limit?: number): Readonly<{
    intents: readonly Readonly<{
        progress: ProgressIntent;
        roles: readonly ("switch-axis" | "wing-progress" | "lateral-detour" | "retreat-detour")[];
        from: Lane;
        to: Lane;
        pressureBefore: number;
        pressureAfter: number;
        forwardOpenBefore: number;
        forwardOpenAfter: number;
        openDepthBefore: number;
        openDepthAfter: number;
        conditional: true;
    }>[];
    diagnostics: Readonly<{
        checks: number;
        truncated: boolean;
        coverage: "supplied-actions-only";
    }>;
}>;
