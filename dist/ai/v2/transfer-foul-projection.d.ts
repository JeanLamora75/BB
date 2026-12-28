import type { Drive } from '../../match/drive.js';
import type { MatchContext } from '../paths.js';
import { type TerminalMacro } from './macro-actions.js';
import { type ProjectionLimits } from './projection-search.js';
type TransferFoulAction = Extract<TerminalMacro, {
    kind: 'pass' | 'handoff' | 'foul';
}>;
export declare function projectTransferFoul(source: Drive, action: TransferFoulAction, limits: ProjectionLimits, match?: MatchContext): Readonly<{
    outcomes: readonly {
        probability: number;
        result: Readonly<{
            execution: Readonly<{
                reason: "completed" | "invalidated" | "blocked" | "turnover" | "score" | "phase-change";
                steps: number;
            }>;
            view: Readonly<{
                side: import("../../index.js").Side;
                attackX: 0 | 25;
                weather: "heat" | "sun" | "nice" | "rain" | "blizzard";
                ball: {
                    kind: "loose";
                    cell: number;
                } | {
                    kind: "held";
                    player: number;
                } | {
                    kind: "airborne";
                    cell: number;
                } | {
                    kind: "touchback";
                };
                players: readonly Readonly<{
                    id: number;
                    side: import("../../index.js").Side;
                    player: import("../../index.js").Player;
                    cell: number | null;
                    status: import("../../match/drive.js").Status;
                    spent: number;
                    activated: boolean;
                    dodgeUsed: boolean;
                    leapUsed: boolean;
                    stunnedThisTurn: boolean;
                }>[];
                activation: Readonly<{
                    id: number;
                    action: import("../../match/drive.js").Action;
                }> | null;
                used: readonly import("../../match/drive.js").Action[];
                blitzDone: boolean;
                bonus: boolean;
                bonusEligible: readonly number[];
                blocked: boolean;
                turnover: boolean;
                closed: boolean;
                landing: boolean;
                scorer: import("../../index.js").Side | null;
                teamRerollAvailable: boolean;
            }>;
            rerolls: readonly number[];
            bribes: readonly number[];
            settled: boolean;
            events: readonly import("../../index.js").Event[];
            matchContext: MatchContext | null;
            changes: readonly Readonly<{
                player: number;
                side: import("../../index.js").Side;
                from: number | null;
                to: number | null;
                before: import("../../match/drive.js").Status;
                after: import("../../match/drive.js").Status;
            }>[];
            receiverHasBall: boolean | null;
            possessionSide: import("../../index.js").Side | null;
        }>;
    }[];
    replays: number;
    draws: number;
    completedMass: number;
    omittedMass: number;
    frontierOmittedMass: number;
    drawOmittedMass: number;
    pendingMass: number;
    complete: boolean;
}>;
export {};
