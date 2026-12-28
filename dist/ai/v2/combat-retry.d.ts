import type { Drive, Retry } from '../../match/drive.js';
import type { MatchContext } from '../paths.js';
import { type CombatObjective } from './combat-context.js';
export type RetryInterval = Readonly<{
    lower: number;
    upper: number;
}>;
export type RetryAlternative = Readonly<{
    choice: Retry;
    value: RetryInterval | null;
    teamCost: RetryInterval | null;
}>;
export declare function retryContext(d: Drive, match?: MatchContext, objectives?: readonly CombatObjective[]): Readonly<{
    context: Readonly<{
        phase: import("./macro-actions.js").MacroContext;
        side: import("../../index.js").Side;
        enemy: import("../../index.js").Side;
        half: number | null;
        margin: number | null;
        turnsRemaining: number | null;
        opponentTurnsRemaining: number | null;
        possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
        holder: number | null;
        ballCell: number | null;
        eligible: number | null;
        numericalBalance: number;
        lastTurn: boolean | null;
        resources: Readonly<{
            rerollStock: number | null;
            opponentRerollStock: number | null;
            opponentBribes: number | null;
            blitz: boolean;
            pass: boolean;
            handoff: boolean;
            foul: boolean;
            teamReroll: boolean;
            bribes: number | null;
        }>;
    }>;
    objectives: readonly CombatObjective[];
    kind: "block" | "check" | "none";
    options: readonly Retry[];
    check: ("pass" | "dodge" | "gfi" | "pickup" | "catch" | "blitz-gfi" | "interception" | "leap" | "leap-gfi") | null;
    failed: boolean | null;
    actorSide: import("../../index.js").Side | null;
    successOnRetry: number | null;
    block: Readonly<{
        chooser: import("../../index.js").Side;
        attackerChooses: boolean;
        rolls: readonly {
            faces: readonly import("../../match/block.js").BlockFace[];
            probability: number;
        }[];
        outcomes: readonly Readonly<import("../../match/block.js").BlockOutcome>[];
        safeKnockdown: Readonly<{
            minimum: number;
            maximum: number;
            ifChooserFavors: number;
            ifChooserOpposes: number;
        }>;
        turnover: Readonly<{
            minimum: number;
            maximum: number;
            ifChooserFavors: number;
            ifChooserOpposes: number;
        }>;
        push: Readonly<{
            minimum: number;
            maximum: number;
            ifChooserFavors: number;
            ifChooserOpposes: number;
        }>;
        defenderDown: Readonly<{
            minimum: number;
            maximum: number;
            ifChooserFavors: number;
            ifChooserOpposes: number;
        }>;
    }> | null;
}>;
export declare function compareRetries(options: readonly Retry[], alternatives: readonly RetryAlternative[]): Readonly<{
    choice: Retry | null;
    status: "selected" | "defer";
    entries: readonly Readonly<{
        choice: Retry;
        interval: Readonly<{
            lower: number;
            upper: number;
        }> | null;
    }>[];
    complete: boolean;
}>;
export declare function binaryRetryValue(chance: number, success: RetryInterval, failure: RetryInterval): RetryInterval;
