import { type Side, type Team } from '../index.js';
import { Drive, type Placement } from './drive.js';
import { type KickEffect } from './kickoff.js';
type Setup = readonly [readonly Placement[], readonly Placement[]];
export declare class MatchSession {
    #private;
    observeDrive(observer: (operation: string, state: unknown, eventCount: number) => void): void;
    observeSession(observer: (operation: string) => void): void;
    get unavailable(): {
        id: number;
        status: "ko" | "injured" | "ejected" | "heat";
    }[];
    constructor(teams: readonly [Team, Team], seed: number, firstReceiver: Side, turnsPerHalf?: number);
    get clockPhase(): "setup" | "turn" | "half-time" | "finished";
    get phase(): ("setup" | "turn" | "half-time" | "finished") | "kick-event" | "bonus" | "landing";
    get half(): number;
    get score(): readonly [number, number];
    get turns(): readonly [number, number];
    get receiver(): Side;
    get weather(): "heat" | "sun" | "nice" | "rain" | "blizzard";
    get fame(): number[];
    get bribes(): readonly [number, number] | number[];
    get drive(): Drive | null;
    get rerolls(): readonly [number, number] | number[];
    events(): readonly import("../index.js").Event[];
    prepare(): readonly [readonly number[], readonly number[]];
    available(): readonly [readonly number[], readonly number[]];
    emptyRestart(): void;
    startNormalFixture(setup: readonly [readonly Placement[], readonly Placement[]], ballCell: number, kickoff?: KickEffect): Drive;
    get kickoffPending(): {
        sum: number;
        target: number;
        landing: number | null;
        effect: KickEffect;
    } | null;
    drawKickoff(setup: Setup, target: number): void;
    resolveKickoff(decision?: {
        placements?: readonly Placement[];
        highKickId?: number;
    }): Drive | null;
    finishFixture(): void;
}
export {};
