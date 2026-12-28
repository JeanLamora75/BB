import type { TurnClock } from './rules.js';
import type { ScriptedProjectionRng } from './projection-rng.js';
import { Rng, type Team, type Side, type Player } from '../index.js';
import { type BlockFace } from './block.js';
import type { KickEffect } from './kickoff.js';
import { type PassRange, type RangeLimits } from './pass.js';
import { type Weather } from './rules.js';
export type Status = 'reserve' | 'standing' | 'prone' | 'stunned' | 'ko' | 'injured' | 'ejected';
export type Action = 'move' | 'block' | 'blitz' | 'pass' | 'handoff' | 'foul';
type Check = 'dodge' | 'gfi' | 'pickup' | 'catch' | 'blitz-gfi' | 'pass' | 'interception' | 'leap' | 'leap-gfi';
type Ball = {
    kind: 'loose';
    cell: number;
} | {
    kind: 'held';
    player: number;
} | {
    kind: 'airborne';
    cell: number;
} | {
    kind: 'touchback';
};
type Pending = {
    player: number;
    check: Check;
    roll: number;
    destination: number;
    required: number;
};
export type Retry = 'skill' | 'team' | 'decline';
export interface Placement {
    readonly id: number;
    readonly cell: number;
}
export interface DriveOptions {
    readonly teams: readonly [Team, Team];
    readonly first: Side;
    readonly seed: number;
    readonly weather: Weather;
    readonly setup: readonly [readonly Placement[], readonly Placement[]];
    readonly ballCell: number;
    readonly reversed?: boolean;
    readonly rngState?: readonly number[];
    readonly unavailable?: readonly {
        id: number;
        status: 'ko' | 'injured' | 'ejected' | 'heat';
    }[];
    readonly rerolls?: readonly [number, number];
    readonly kickoff?: KickEffect;
    readonly bribes?: readonly [number, number];
    readonly kickoffPlacement?: readonly [readonly Placement[], readonly Placement[]];
    readonly kickoffLanding?: {
        receiver: Side;
        cell: number | null;
    };
    readonly reviewSuccessfulRolls?: boolean;
    readonly bonusReceiver?: Side;
    readonly onBonusEnd?: () => Side;
    readonly onTurnEnd?: (scorer: Side | null) => Side | null;
    readonly observe?: (operation: string, state: unknown, eventCount: number) => void;
}
declare const projectionFork: unique symbol;
type ProjectionForkOptions = {
    readonly token: typeof projectionFork;
    readonly source: Drive;
    readonly seed: number;
    readonly rng?: Rng;
    readonly clock?: TurnClock;
};
export declare class Drive {
    #private;
    constructor(o: DriveOptions | ProjectionForkOptions);
    forkForProjection(seed: number, rng?: ScriptedProjectionRng, clock?: TurnClock): Drive;
    replayView(): {
        trajectory: {
            x: number;
            y: number;
            kind: "scatter" | "bounce";
        } | null;
        view: Readonly<{
            side: Side;
            attackX: 0 | 25;
            weather: "heat" | "sun" | "nice" | "rain" | "blizzard";
            ball: Ball;
            players: readonly Readonly<{
                id: number;
                side: Side;
                player: Player;
                cell: number | null;
                status: Status;
                spent: number;
                activated: boolean;
                dodgeUsed: boolean;
                leapUsed: boolean;
                stunnedThisTurn: boolean;
            }>[];
            activation: Readonly<{
                id: number;
                action: Action;
            }> | null;
            used: readonly Action[];
            blitzDone: boolean;
            bonus: boolean;
            bonusEligible: readonly number[];
            blocked: boolean;
            turnover: boolean;
            closed: boolean;
            landing: boolean;
            scorer: Side | null;
            teamRerollAvailable: boolean;
        }>;
        pending: Pending | null;
        blockPending: {
            target: number;
            plan: {
                offensive: number[];
                defensive: number[];
                attackerStrength: number;
                defenderStrength: number;
                dice: 1 | 2 | 3;
                chooser: Side;
            };
            faces: BlockFace[];
            retried: boolean;
        } | null;
        foulPending: number | null;
        unresolvedBall: number | null;
        passing: {
            candidates: number[];
            id: number;
            from: number;
            target: number;
            range: PassRange;
            zones: number;
        } | null;
        transferSide: Side | null;
        landingReceiver: Side | null;
        bonusReceiver: Side | null;
        leapRemaining: number;
        rerolls: readonly [number, number];
        bribes: readonly [number, number];
    };
    tacticalView(): Readonly<{
        side: Side;
        attackX: 0 | 25;
        weather: "heat" | "sun" | "nice" | "rain" | "blizzard";
        ball: Ball;
        players: readonly Readonly<{
            id: number;
            side: Side;
            player: Player;
            cell: number | null;
            status: Status;
            spent: number;
            activated: boolean;
            dodgeUsed: boolean;
            leapUsed: boolean;
            stunnedThisTurn: boolean;
        }>[];
        activation: Readonly<{
            id: number;
            action: Action;
        }> | null;
        used: readonly Action[];
        blitzDone: boolean;
        bonus: boolean;
        bonusEligible: readonly number[];
        blocked: boolean;
        turnover: boolean;
        closed: boolean;
        landing: boolean;
        scorer: Side | null;
        teamRerollAvailable: boolean;
    }>;
    get bribes(): readonly [number, number];
    get weather(): Weather;
    get closed(): boolean;
    checkpoint(): {
        rngState: number[];
        bribes: [number, number];
        weather: "heat" | "sun" | "nice" | "rain" | "blizzard";
        rerolls: [number, number];
        players: {
            id: number;
            side: Side;
            player: Player;
            cell: number | null;
            status: Status;
            spent: number;
            activated: boolean;
            dodgeUsed: boolean;
            leapUsed: boolean;
            stunnedThisTurn: boolean;
        }[];
    };
    get landingActive(): boolean;
    get bonusActive(): boolean;
    get bonusEligible(): readonly number[];
    get side(): Side;
    get rerolls(): readonly [number, number];
    get turnover(): boolean;
    get unresolvedBall(): number | null;
    get ball(): Ball;
    get pending(): Pending | null;
    get scorer(): Side | null;
    get activation(): Readonly<{
        id: number;
        action: Action;
    }> | null;
    player(id: number): Readonly<{
        id: number;
        side: Side;
        player: Player;
        cell: number | null;
        status: Status;
        spent: number;
        activated: boolean;
        dodgeUsed: boolean;
        leapUsed: boolean;
        stunnedThisTurn: boolean;
    }>;
    occupant(c: number): number;
    zone(side: Side, c: number): number;
    events(): readonly import("../index.js").Event[];
    teamRetryUnavailableReason(player: number): 'no_stock' | 'already_used' | 'rule_forbidden' | null;
    recordAiRetryDecision(data: {
        player: number;
        check: string;
        decision: string;
        reason: string;
        stock: number;
        remaining: number;
        unactivated: number;
        chance: number;
        possession: boolean;
        bonus: boolean;
    }): void;
    begin(id: number, action: Action): void;
    stand(): void;
    step(destination: number): void;
    leap(destination: number): void;
    retryOptions(): readonly Retry[];
    resolveFailure(choice: Retry): void;
    handoff(id: number): void;
    get interceptionOptions(): readonly number[];
    declarePass(target: number, limits: RangeLimits | 'historical-chart-v1', width: number): void;
    chooseInterception(side: Side, id: number | null): void;
    pass(target: number, limits: RangeLimits | 'historical-chart-v1', width: number, interceptor?: number): void;
    get blockPending(): {
        target: number;
        plan: {
            offensive: number[];
            defensive: number[];
            attackerStrength: number;
            defenderStrength: number;
            dice: 1 | 2 | 3;
            chooser: Side;
        };
        faces: BlockFace[];
        retried: boolean;
    } | null;
    startBlock(target: number, offensive?: readonly number[], defensive?: readonly number[]): void;
    rerollBlock(): void;
    resolveBlock(side: Side, index: number, choices?: readonly number[], follow?: boolean, use?: {
        attackerBlock?: boolean;
        defenderBlock?: boolean;
        defenderDodge?: boolean;
    }): void;
    get foulPending(): number | null;
    foul(target: number): void;
    resolveEjection(useBribe: boolean): void;
    finishAction(): void;
    endTurn(): void;
    touchbackOptions(): readonly number[];
    awardTouchback(id: number): void;
    assertConsistent(): void;
}
export {};
