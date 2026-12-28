import { type TacticalView } from '../paths.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare function defensiveDeadline(distance: number, allowance: number, turns: number | null): Readonly<{
    horizon: number | null;
    urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
}>;
export declare function defensiveContext(view: TacticalView, snapshot?: Snapshot | null): Readonly<{
    normal: boolean;
    possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
    side: import("../../index.js").Side;
    enemy: 0 | 1;
    half: number | null;
    scoreMargin: number | null;
    opponentTurnsRemaining: number | null;
    protectLead: boolean;
    carrier: Readonly<{
        player: number;
        cell: number;
        distance: number;
        horizon: number | null;
        deadline: boolean | null;
        immediateGeometry: boolean;
        bestConditionalScoreRoute: number | null;
        coverage: "unavailable" | "partial" | "searched";
        pressure: number;
    }> | null;
    receivers: readonly Readonly<{
        deadline: Readonly<{
            horizon: number | null;
            urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
        }>;
        passRange: import("../../match/pass.js").PassRange | null;
        marking: number;
        conditional: true;
        player: number;
        cell: number;
        distance: number;
        reach: number;
        advanced: boolean;
        scoringReach: boolean;
        marked: boolean;
    }>[];
    lanes: readonly Readonly<{
        critical: boolean;
        defenders: readonly number[] | null;
        cell: number;
        distance: number;
        coverage: number;
        occupiedByDefender: boolean;
        occupiedByOpponent: boolean;
    }>[];
    coverage: "unavailable" | "partial" | "searched";
    urgent: boolean;
    conditional: true;
}>;
export {};
