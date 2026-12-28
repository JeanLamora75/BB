import type { MatchDiagnostic } from '../ai/match.js';
export declare function tacticalReport(result: MatchDiagnostic): {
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
        side: import("../index.js").Side;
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
