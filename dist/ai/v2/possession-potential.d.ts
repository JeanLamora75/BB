import { type Side } from '../../index.js';
import { type TacticalView } from '../paths.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare function possessionPotential(view: TacticalView, snapshot?: Snapshot | null): Readonly<{
    ballKind: "loose" | "held" | "airborne" | "touchback";
    ballCell: number | null;
    holder: number | null;
    holderSide: Side | null;
    teams: readonly [Readonly<{
        readonly side: Side;
        readonly possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
        readonly adjacentStanding: readonly number[];
        readonly nearestStandingDistance: number | null;
        readonly directBlocks: readonly Readonly<{
            attacker: number;
            knockdownWithoutAttackerDown: number;
            turnover: number;
        }>[];
        readonly directBlockContext: "unavailable" | "available";
        readonly bestDirectKnockdown: number | null;
        readonly blitzCoverage: "unavailable" | "partial" | "searched";
        readonly blitzAttackers: readonly number[];
        readonly bestBlitzKnockdown: number | null;
        readonly recoveryCoverage: "unavailable" | "partial" | "searched" | "not-applicable";
        readonly recovery: readonly Readonly<{
            player: number;
            bestConditionalSuccess: number;
        }>[];
        readonly bestRecoveryRoute: number | null;
    }>, Readonly<{
        readonly side: Side;
        readonly possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
        readonly adjacentStanding: readonly number[];
        readonly nearestStandingDistance: number | null;
        readonly directBlocks: readonly Readonly<{
            attacker: number;
            knockdownWithoutAttackerDown: number;
            turnover: number;
        }>[];
        readonly directBlockContext: "unavailable" | "available";
        readonly bestDirectKnockdown: number | null;
        readonly blitzCoverage: "unavailable" | "partial" | "searched";
        readonly blitzAttackers: readonly number[];
        readonly bestBlitzKnockdown: number | null;
        readonly recoveryCoverage: "unavailable" | "partial" | "searched" | "not-applicable";
        readonly recovery: readonly Readonly<{
            player: number;
            bestConditionalSuccess: number;
        }>[];
        readonly bestRecoveryRoute: number | null;
    }>];
}>;
export {};
