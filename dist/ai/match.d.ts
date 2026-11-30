import { type Side, type Team } from '../index.js';
import { MatchSession } from '../match/session.js';
import type { Placement, Drive } from '../match/drive.js';
import { type Level, type TurnDiagnostic } from './search.js';
import { teamStats } from '../stats/team.js';
import { type ReplayEnvelope, type ReplayFrame } from '../replay/replay.js';
export declare function autoSetup(available: readonly number[], physical: Side): Placement[];
export declare function settleLanding(d: Drive): void;
export type MatchTurnDiagnostic = TurnDiagnostic & {
    readonly half: number;
    readonly step: number;
    readonly turnCounters: readonly number[];
};
export declare class MatchDiagnosticError extends Error {
    readonly diagnostics: readonly MatchTurnDiagnostic[];
    readonly phase: string;
    readonly step: number;
    readonly partial: {
        events: ReturnType<MatchSession['events']>;
        frames: readonly ReplayFrame[];
        score: readonly number[];
        turns: readonly number[];
    } | null;
    constructor(message: string, diagnostics: readonly MatchTurnDiagnostic[], phase: string, step: number, partial?: {
        events: ReturnType<MatchSession['events']>;
        frames: readonly ReplayFrame[];
        score: readonly number[];
        turns: readonly number[];
    } | null);
}
export type MatchDiagnostic = {
    score: readonly number[];
    turns: readonly number[];
    steps: number;
    expanded: number;
    events: ReturnType<MatchSession['events']>;
    statistics: ReturnType<typeof teamStats>;
    aiDiagnostics: readonly MatchTurnDiagnostic[];
    replay: ReplayEnvelope;
};
export type MatchProgress = {
    readonly half: number;
    readonly turns: readonly number[];
    readonly phase: string;
    readonly step: number;
};
export declare function simulateMatch(teams: readonly [Team, Team], levels: readonly [Level, Level], seed: number, receiver: Side, onProgress?: (progress: MatchProgress) => void, turnsPerHalf?: number): MatchDiagnostic;
