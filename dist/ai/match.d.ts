import { type Side, type Team } from '../index.js';
import { MatchSession } from '../match/session.js';
import type { Placement, Drive } from '../match/drive.js';
import { type Level, type TurnDiagnostic } from './search.js';
import { teamStats } from '../stats/team.js';
import { type ReplayEnvelope, type ReplayFrame } from '../replay/replay.js';
import { type MatchLineup } from './lineup.js';
import { type OffensiveTurnResult } from './v2/index.js';
import { stagnationLevel, type StagnationMemory } from './v2/stagnation.js';
import { playExperimentalBonus } from './v2/experimental-bonus.js';
import { playExperimentalTurn } from './v2/experimental-turn.js';
export type AiVersion = 'V1' | 'V2' | 'V2X';
export type MatchAiOptions = Readonly<{
    versions: readonly [AiVersion, AiVersion];
    v2Budget?: number;
    v2Budgets?: readonly [number, number];
}>;
export type V2MatchTurnDiagnostic = OffensiveTurnResult & {
    readonly half: number;
    readonly step: number;
    readonly side: Side;
    readonly bonus: boolean;
    readonly turnCounters: readonly number[];
    readonly stagnation?: StagnationMemory | null;
    readonly stagnationLevel?: ReturnType<typeof stagnationLevel>;
};
export declare function autoSetup(available: readonly number[], physical: Side): Placement[];
export declare function settleLanding(d: Drive, experimentalReceiver?: boolean): void;
export type MatchTurnDiagnostic = TurnDiagnostic & {
    readonly half: number;
    readonly step: number;
    readonly turnCounters: readonly number[];
    readonly strategyId?: string;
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
    readonly v2Diagnostics: readonly V2MatchTurnDiagnostic[];
    readonly v2xDiagnostics: readonly V2XTurnDiagnostic[];
    readonly v2xBonusDiagnostics: readonly V2XBonusDiagnostic[];
    constructor(message: string, diagnostics: readonly MatchTurnDiagnostic[], phase: string, step: number, partial?: {
        events: ReturnType<MatchSession['events']>;
        frames: readonly ReplayFrame[];
        score: readonly number[];
        turns: readonly number[];
    } | null, v2Diagnostics?: readonly V2MatchTurnDiagnostic[], v2xDiagnostics?: readonly V2XTurnDiagnostic[], v2xBonusDiagnostics?: readonly V2XBonusDiagnostic[]);
}
export type V2XTurnDiagnostic = Omit<ReturnType<typeof playExperimentalTurn>, 'state'> & {
    readonly side: Side;
    readonly half: number;
    readonly step: number;
};
export type V2XBonusDiagnostic = ReturnType<typeof playExperimentalBonus> & {
    readonly side: Side;
    readonly half: number;
    readonly step: number;
    readonly turnsBefore: readonly number[];
    readonly turnsAfter: readonly number[];
};
export type MatchDiagnostic = {
    v2xBonusDiagnostics?: readonly V2XBonusDiagnostic[];
    v2xDiagnostics?: readonly V2XTurnDiagnostic[];
    score: readonly number[];
    turns: readonly number[];
    steps: number;
    expanded: number;
    events: ReturnType<MatchSession['events']>;
    statistics: ReturnType<typeof teamStats>;
    aiDiagnostics: readonly MatchTurnDiagnostic[];
    v2Diagnostics?: readonly V2MatchTurnDiagnostic[];
    aiVersions?: readonly [AiVersion, AiVersion];
    v2EffectiveBudgets?: readonly [number, number];
    replay: ReplayEnvelope;
};
export type MatchProgress = {
    readonly half: number;
    readonly turns: readonly number[];
    readonly phase: string;
    readonly step: number;
};
export declare function simulateMatch(teams: readonly [Team, Team], levels: readonly [Level, Level], seed: number, receiver: Side, onProgress?: (progress: MatchProgress) => void, turnsPerHalf?: number, lineups?: readonly [MatchLineup, MatchLineup], aiOptions?: MatchAiOptions): MatchDiagnostic;
