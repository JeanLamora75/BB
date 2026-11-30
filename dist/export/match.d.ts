import type { Team, Side } from '../index.js';
import { type MatchDiagnostic } from '../ai/match.js';
import type { Level } from '../ai/search.js';
export { canonicalJson } from './canonical.js';
export declare function csvTable(columns: readonly string[], rows: readonly (readonly unknown[])[]): string;
export declare function exportMatch(result: MatchDiagnostic): {
    archive: {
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
    playersCsv: string;
    teamsCsv: string;
    aiCsv: string;
    eventsCsv: string;
};
export declare function simulateExport(teams: readonly [Team, Team], levels: readonly [Level, Level], seed: number, receiver: Side): {
    archive: {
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
    playersCsv: string;
    teamsCsv: string;
    aiCsv: string;
    eventsCsv: string;
} | {
    archive: {
        readonly schema: "bb-match-export-v1";
        readonly status: "failure";
        readonly metadata: {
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
        readonly limitations: readonly ["Pas de résultat de match réussi ; données partielles non certifiées comme replay complet."];
    };
    json: string;
};
