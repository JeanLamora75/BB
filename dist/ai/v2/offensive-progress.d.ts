import type { TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
export type ProgressRole = 'touchdown' | 'recover' | 'reliable-progress' | 'ambitious-progress' | 'lateral' | 'retreat' | 'hold' | 'prepare-next-turn';
export declare function remainingCarrierTurns(distance: number, allowance: number): number | null;
export type ProgressIntent = Readonly<{
    action: MoveMacro;
    roles: readonly ProgressRole[];
    originDistance: number;
    destinationDistance: number;
    progress: number;
    conditionalSuccess: number;
    futureTurnsLowerBound: number | null;
    futureTurnsAvailable: number | null;
    deadline: 'scores-now' | 'optimistically-feasible' | 'carrier-too-slow' | 'unknown';
    enemyZones: number | null;
    opponentCoverageIncomplete: boolean;
}>;
export declare function offensiveProgress(view: TacticalView, actions: readonly MacroAction[], reliableThreshold?: number): Readonly<{
    intents: readonly Readonly<{
        action: MoveMacro;
        roles: readonly ProgressRole[];
        originDistance: number;
        destinationDistance: number;
        progress: number;
        conditionalSuccess: number;
        futureTurnsLowerBound: number | null;
        futureTurnsAvailable: number | null;
        deadline: "scores-now" | "optimistically-feasible" | "carrier-too-slow" | "unknown";
        enemyZones: number | null;
        opponentCoverageIncomplete: boolean;
    }>[];
    diagnostics: Readonly<{
        normal: boolean;
        rejected: number;
        searchTruncated: boolean;
        futureTurnsAvailable: number | null;
        coverage: "supplied-actions-only";
    }>;
}>;
