import { type Side } from '../../index.js';
import type { TacticalView } from '../paths.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare function scoringPotential(view: TacticalView, snapshot?: Snapshot | null): Readonly<{
    teams: readonly [Readonly<{
        readonly side: Side;
        readonly horizon: "current-turn" | "projected-next-turn";
        readonly carrierDistance: number | null;
        readonly carrierHorizon: number | null;
        readonly withinRemainingTurns: boolean | null;
        readonly bestScoreRoute: number | null;
        readonly scoringRouteCount: number;
        readonly bestRemainingDistance: number | null;
        readonly openGoalDistance: number | null;
        readonly receivers: readonly Readonly<{
            player: number;
            distance: number;
            theoreticalTurnsAfterReception: number;
            enemyZones: number | null;
        }>[];
        readonly coverage: "unavailable" | "partial" | "searched";
    }>, Readonly<{
        readonly side: Side;
        readonly horizon: "current-turn" | "projected-next-turn";
        readonly carrierDistance: number | null;
        readonly carrierHorizon: number | null;
        readonly withinRemainingTurns: boolean | null;
        readonly bestScoreRoute: number | null;
        readonly scoringRouteCount: number;
        readonly bestRemainingDistance: number | null;
        readonly openGoalDistance: number | null;
        readonly receivers: readonly Readonly<{
            player: number;
            distance: number;
            theoreticalTurnsAfterReception: number;
            enemyZones: number | null;
        }>[];
        readonly coverage: "unavailable" | "partial" | "searched";
    }>];
}>;
export {};
