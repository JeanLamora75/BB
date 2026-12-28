import { type Side } from '../../index.js';
import type { TacticalView } from '../paths.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export type OffensiveObservation = Readonly<{
    driveId: string;
    side: Side;
    half: number;
    turn: number;
    distance: number;
    routeDistance: number | null;
    scoreRoute: number | null;
}>;
export type OffensiveIntent = 'advance' | 'protect' | 'open-lane' | 'transfer' | 'flank';
export type OffensiveMemory = Readonly<{
    intent?: OffensiveIntent;
    intentTurn?: number;
    last: OffensiveObservation;
    bestDistance: number;
    bestRouteDistance: number | null;
    bestScoreRoute: number | null;
    stagnantTurns: number;
    observedTurns: number;
    turnImproved: boolean;
}>;
export declare function offensiveContext(view: TacticalView, driveId: string, snapshot?: Snapshot | null): Readonly<{
    observation: Readonly<{
        driveId: string;
        side: Side;
        half: number;
        turn: number;
        distance: number;
        routeDistance: number | null;
        scoreRoute: number | null;
    }> | null;
    possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
    turnsRemaining: number | null;
    carrierHorizon: number | null;
    withinRemainingTurns: boolean | null;
    coverage: "unavailable" | "partial" | "searched";
    urgent: boolean;
}>;
export declare function observeOffense(previous: OffensiveMemory | null, o: OffensiveObservation | null): OffensiveMemory | null;
export declare function offensiveSearchPressure(memory: OffensiveMemory | null): 'normal' | 'broaden' | 'urgent-broaden';
export {};
