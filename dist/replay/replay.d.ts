import type { Event, Side, Team } from '../index.js';
import type { Drive } from '../match/drive.js';
import type { MatchSession } from '../match/session.js';
import type { MatchDiagnostic, MatchTurnDiagnostic, AiVersion, V2MatchTurnDiagnostic, V2XTurnDiagnostic, V2XBonusDiagnostic } from '../ai/match.js';
import type { Level } from '../ai/search.js';
import { experimentalLimits } from '../ai/v2/experimental-config.js';
import { AI_CONFIG } from '../ai/paths.js';
export type ReplayState = {
    half: number;
    phase: string;
    score: readonly number[];
    turns: readonly number[];
    receiver: Side;
    weather: string;
    rerolls: readonly number[];
    bribes: readonly number[];
    unavailable?: MatchSession['unavailable'];
    drive: null | ReturnType<Drive['replayView']>;
};
export type ReplayFrame = {
    index: number;
    eventCount: number;
    operation: string;
    state: ReplayState;
};
export declare function observeState(s: MatchSession): ReplayState;
/** Only committed public commands; no hypothetical beam states or RNG access. */
export declare class ReplayRecorder {
    #private;
    private readonly session;
    constructor(session: MatchSession);
    capture(operation: string): void;
    attach(): void;
    frames(): readonly ReplayFrame[];
}
export type ReplayEnvelope = {
    schema: 'bb-replay-v1';
    eventVersion: 1;
    coverage: 'command-boundaries' | 'observed-transitions';
    metadata: {
        teams: readonly [Team, Team];
        levels: readonly [Level, Level];
        seed: number;
        firstReceiver: Side;
        turnsPerHalf?: number;
        config: typeof AI_CONFIG;
        aiVersions?: readonly [AiVersion, AiVersion];
        v2EffectiveBudgets?: readonly [number, number];
        experimentalPreset?: string;
        experimentalLimits?: readonly (ReturnType<typeof experimentalLimits> | null)[];
    };
    j0: {
        score: readonly number[];
        statistics: MatchDiagnostic['statistics'];
    };
    j1: readonly Event[];
    j2: {
        events: readonly Event[];
        frames: readonly ReplayFrame[];
        deltas?: readonly ReplayDelta[];
    };
    j3: readonly MatchTurnDiagnostic[];
    v2Diagnostics?: readonly V2MatchTurnDiagnostic[];
    v2xDiagnostics?: readonly V2XTurnDiagnostic[];
    v2xBonusDiagnostics?: readonly V2XBonusDiagnostic[];
};
export declare function makeReplay(teams: readonly [Team, Team], levels: readonly [Level, Level], seed: number, firstReceiver: Side, result: Omit<MatchDiagnostic, 'replay'>, frames: readonly ReplayFrame[], turnsPerHalf?: number): ReplayEnvelope;
/** Independent playback of recorded observations, not a rules re-simulation. */
export declare function validateReplay(replay: ReplayEnvelope): void;
export declare function replayAt(replay: ReplayEnvelope, index: number): ReplayState;
/** Ordered field-level replacements, independent of the rules engine.
 * A frame is an observation, not an inferred regulatory outcome. */
export type ReplayDelta = {
    index: number;
    eventCount: number;
    operation: string;
    changes: Partial<ReplayState>;
};
export declare function replayDeltas(frames: readonly ReplayFrame[]): readonly ReplayDelta[];
export declare function reconstructReplay(deltas: readonly ReplayDelta[]): readonly ReplayFrame[];
export declare function narrateEvent(e: Event): string | null;
