import type { Team, Side } from '../index.js';
import { type MatchDiagnostic, type MatchAiOptions } from '../ai/match.js';
import type { Level } from '../ai/search.js';
export { canonicalJson } from './canonical.js';
export declare function csvTable(columns: readonly string[], rows: readonly (readonly unknown[])[]): string;
export declare function exportMatch(result: MatchDiagnostic): {
    playersCsv: string;
    teamsCsv: string;
    aiCsv: string;
    eventsCsv: string;
    v2xCsv?: string;
    archive: {
        readonly tactical: {
            schema: string;
            players: {
                inactiveHalves: boolean[];
                id: number;
                side: number;
                fieldHalves: boolean[];
                actions: number[];
                moves: number[];
                carrierProgress: number[];
                carrierMoves: number[];
                closestToGoal: number | null;
            }[];
            halves: {
                half: number;
                pickupAttempts: number;
                pickupRerolls: number;
                pickups: number;
                catches: number;
                touchbacks: number;
                firstPickup: {
                    side: number;
                    turn: number;
                    seq: number;
                } | null;
                firstPossession: {
                    side: number;
                    turn: number;
                    operation: string;
                } | null;
                turnStarts: number[];
                looseTurnStarts: number;
                unknownTurnStarts: number;
            }[];
            turnEnds: {
                half: number;
                side: Side;
                turn: number;
                bonus: boolean;
                reason: "blocked" | "turnover" | "end-turn" | "score" | "phase-change" | "exception";
                actions: number | null;
                expanded: number;
                fallbackExpanded: number;
                budgetExhausted: boolean;
                finalDecision: "block" | "blitz" | "move" | "pass" | "handoff" | "foul" | "move-pass" | "end" | null;
            }[];
            limitations: string[];
        };
        readonly schema: "bb-match-export-v1";
        readonly status: "success";
        readonly replay: import("../replay/replay.js").ReplayEnvelope;
        readonly individual: import("../stats/individual.js").IndividualReport;
        readonly summary: {
            readonly score: readonly number[];
            readonly turns: readonly number[];
            readonly steps: number;
            readonly expanded: number;
        };
    };
    json: string;
    tacticalJson: string;
};
export declare function simulateExport(teams: readonly [Team, Team], levels: readonly [Level, Level], seed: number, receiver: Side, options?: MatchAiOptions): {
    playersCsv: string;
    teamsCsv: string;
    aiCsv: string;
    eventsCsv: string;
    v2xCsv?: string;
    archive: {
        readonly tactical: {
            schema: string;
            players: {
                inactiveHalves: boolean[];
                id: number;
                side: number;
                fieldHalves: boolean[];
                actions: number[];
                moves: number[];
                carrierProgress: number[];
                carrierMoves: number[];
                closestToGoal: number | null;
            }[];
            halves: {
                half: number;
                pickupAttempts: number;
                pickupRerolls: number;
                pickups: number;
                catches: number;
                touchbacks: number;
                firstPickup: {
                    side: number;
                    turn: number;
                    seq: number;
                } | null;
                firstPossession: {
                    side: number;
                    turn: number;
                    operation: string;
                } | null;
                turnStarts: number[];
                looseTurnStarts: number;
                unknownTurnStarts: number;
            }[];
            turnEnds: {
                half: number;
                side: Side;
                turn: number;
                bonus: boolean;
                reason: "blocked" | "turnover" | "end-turn" | "score" | "phase-change" | "exception";
                actions: number | null;
                expanded: number;
                fallbackExpanded: number;
                budgetExhausted: boolean;
                finalDecision: "block" | "blitz" | "move" | "pass" | "handoff" | "foul" | "move-pass" | "end" | null;
            }[];
            limitations: string[];
        };
        readonly schema: "bb-match-export-v1";
        readonly status: "success";
        readonly replay: import("../replay/replay.js").ReplayEnvelope;
        readonly individual: import("../stats/individual.js").IndividualReport;
        readonly summary: {
            readonly score: readonly number[];
            readonly turns: readonly number[];
            readonly steps: number;
            readonly expanded: number;
        };
    };
    json: string;
    tacticalJson: string;
} | {
    archive: {
        readonly limitations: readonly ["Pas de résultat de match réussi ; données partielles non certifiées comme replay complet."];
        readonly v2xDiagnostics?: readonly import("../ai/match.js").V2XTurnDiagnostic[];
        readonly v2xBonusDiagnostics?: readonly import("../ai/match.js").V2XBonusDiagnostic[];
        readonly schema: "bb-match-export-v1";
        readonly status: "failure";
        readonly metadata: {
            readonly aiOptions?: Readonly<{
                versions: readonly [import("../ai/match.js").AiVersion, import("../ai/match.js").AiVersion];
                v2Budget?: number;
                v2Budgets?: readonly [number, number];
            }>;
            readonly teams: readonly [Team, Team];
            readonly levels: readonly ["A" | "B" | "C", "A" | "B" | "C"];
            readonly seed: number;
            readonly receiver: Side;
        };
        readonly error: {
            readonly message: string;
            readonly phase: string | null;
            readonly step: number | null;
        };
        readonly diagnostics: readonly import("../ai/match.js").MatchTurnDiagnostic[];
        readonly partial: {
            events: ReturnType<import("../match/session.js").MatchSession["events"]>;
            frames: readonly import("../replay/replay.js").ReplayFrame[];
            score: readonly number[];
            turns: readonly number[];
        } | null;
    };
    json: string;
};
