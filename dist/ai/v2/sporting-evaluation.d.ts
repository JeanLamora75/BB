import type { Side } from '../../index.js';
import type { TacticalView } from '../paths.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare const PROVISIONAL_SPORTING_WEIGHTS: Readonly<{
    carrier: 0.65;
    recovery: 0.25;
    receiver: 0.2;
    exposure: 0.35;
    localSupport: 0.1;
    openCorridor: 0.2;
}>;
export type SportingEvaluationOptions = Readonly<{
    reference: Side;
    matchTerminal?: boolean;
    scoreIncludesDriveTouchdown?: boolean;
    bribes?: readonly [number, number];
}>;
export declare function evaluateSportingState(view: TacticalView, snapshot: Snapshot | null, options: SportingEvaluationOptions): Readonly<{
    reference: Side;
    value: number | null;
    scoreMargin: number | null;
    acquired: number | null;
    future: number;
    teams: readonly [Readonly<{
        side: Side;
        potential: number;
        carrier: number;
        corridor: number;
        support: number;
        receiver: number;
        recovery: number;
        exposure: number;
        immediate: number;
        coverage: Readonly<{
            scoring: "unavailable" | "partial" | "searched";
            recovery: "unavailable" | "partial" | "searched" | "not-applicable";
            opponentBlitz: "unavailable" | "partial" | "searched";
            mobility: "unavailable" | "partial" | "searched";
            timeKnown: boolean;
        }>;
    }>, Readonly<{
        side: Side;
        potential: number;
        carrier: number;
        corridor: number;
        support: number;
        receiver: number;
        recovery: number;
        exposure: number;
        immediate: number;
        coverage: Readonly<{
            scoring: "unavailable" | "partial" | "searched";
            recovery: "unavailable" | "partial" | "searched" | "not-applicable";
            opponentBlitz: "unavailable" | "partial" | "searched";
            mobility: "unavailable" | "partial" | "searched";
            timeKnown: boolean;
        }>;
    }>];
    scoreAmbiguous: boolean;
    matchTerminal: boolean;
    driveTerminal: boolean;
    calibrated: false;
    features: Readonly<{
        activeSide: Side;
        half: number | null;
        ballKind: "loose" | "held" | "airborne" | "touchback";
        ballCell: number | null;
        holder: number | null;
        holderSide: Side | null;
        scorer: Side | null;
        driveClosed: boolean;
        turnover: boolean;
        bonus: boolean;
        teams: readonly [Readonly<{
            readonly side: Side;
            readonly goal: number;
            readonly score: number | null;
            readonly turnsPlayed: number | null;
            readonly turnsRemaining: number | null;
            readonly onField: number;
            readonly standing: number;
            readonly prone: number;
            readonly stunned: number;
            readonly eligibleNow: number | null;
            readonly teamRerollAvailable: boolean | null;
            readonly ballDistanceToGoal: number | null;
            readonly possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            readonly reachAvailable: boolean;
            readonly reachTruncated: boolean | null;
            readonly reachHorizon: "current-turn" | "projected-next-turn";
            readonly players: readonly Readonly<{
                id: number;
                status: import("../../match/drive.js").Status;
                goalDistance: number;
                ma: number;
                enemyZones: number | null;
                ballDistance: number | null;
            }>[];
        }>, Readonly<{
            readonly side: Side;
            readonly goal: number;
            readonly score: number | null;
            readonly turnsPlayed: number | null;
            readonly turnsRemaining: number | null;
            readonly onField: number;
            readonly standing: number;
            readonly prone: number;
            readonly stunned: number;
            readonly eligibleNow: number | null;
            readonly teamRerollAvailable: boolean | null;
            readonly ballDistanceToGoal: number | null;
            readonly possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            readonly reachAvailable: boolean;
            readonly reachTruncated: boolean | null;
            readonly reachHorizon: "current-turn" | "projected-next-turn";
            readonly players: readonly Readonly<{
                id: number;
                status: import("../../match/drive.js").Status;
                goalDistance: number;
                ma: number;
                enemyZones: number | null;
                ballDistance: number | null;
            }>[];
        }>];
    }>;
    scoring: Readonly<{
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
    possession: Readonly<{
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
    collective: Readonly<{
        teams: readonly [Readonly<{
            readonly side: Side;
            readonly horizon: "current-turn" | "projected-next-turn";
            readonly onField: number;
            readonly standing: number;
            readonly numericalBalance: number;
            readonly mobility: readonly Readonly<{
                player: number;
                destinations: number;
                certainDestinations: number;
                forwardDestinations: number;
                unmarkedDestinations: number;
                unknownCells: number;
            }>[] | null;
            readonly mobilityCoverage: "unavailable" | "partial" | "searched";
            readonly local: readonly Readonly<{
                player: number;
                allies: number;
                enemies: number;
                balance: number;
            }>[];
            readonly blocks: readonly Readonly<{
                attacker: number;
                target: number;
                signedDice: number;
            }>[] | null;
            readonly receivers: readonly Readonly<{
                player: number;
                depthGain: number;
                enemyZones: number;
                passRange: import("../../match/pass.js").PassRange | null;
                handoffAdjacent: boolean;
            }>[];
            readonly resources: Readonly<{
                blitz: boolean;
                pass: boolean;
                handoff: boolean;
                foul: boolean;
                teamReroll: boolean;
                bribes: number | null;
            }> | null;
            readonly bribes: number | null;
            readonly eligibleActors: number | null;
        }>, Readonly<{
            readonly side: Side;
            readonly horizon: "current-turn" | "projected-next-turn";
            readonly onField: number;
            readonly standing: number;
            readonly numericalBalance: number;
            readonly mobility: readonly Readonly<{
                player: number;
                destinations: number;
                certainDestinations: number;
                forwardDestinations: number;
                unmarkedDestinations: number;
                unknownCells: number;
            }>[] | null;
            readonly mobilityCoverage: "unavailable" | "partial" | "searched";
            readonly local: readonly Readonly<{
                player: number;
                allies: number;
                enemies: number;
                balance: number;
            }>[];
            readonly blocks: readonly Readonly<{
                attacker: number;
                target: number;
                signedDice: number;
            }>[] | null;
            readonly receivers: readonly Readonly<{
                player: number;
                depthGain: number;
                enemyZones: number;
                passRange: import("../../match/pass.js").PassRange | null;
                handoffAdjacent: boolean;
            }>[];
            readonly resources: Readonly<{
                blitz: boolean;
                pass: boolean;
                handoff: boolean;
                foul: boolean;
                teamReroll: boolean;
                bribes: number | null;
            }> | null;
            readonly bribes: number | null;
            readonly eligibleActors: number | null;
        }>];
    }>;
}>;
export {};
