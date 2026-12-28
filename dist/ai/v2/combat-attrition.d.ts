import type { Drive } from '../../match/drive.js';
import type { TacticalView, MatchContext } from '../paths.js';
import type { FoulMacro } from './foul-macros.js';
import { type RetryInterval } from './combat-retry.js';
type Injury = 'unchanged' | 'stunned' | 'ko' | 'injured';
export declare function foulDistribution(armor: number, offensive: number, defensive: number): Readonly<{
    outcomes: readonly Readonly<{
        injury: Injury;
        detected: boolean;
        probability: number;
    }>[];
    armorBreak: number;
    removal: number;
    detection: number;
    removalAndDetection: number;
}>;
export declare function foulConsequences(view: TacticalView, action: FoulMacro): Readonly<{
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
    distribution: Readonly<{
        outcomes: readonly Readonly<{
            injury: Injury;
            detected: boolean;
            probability: number;
        }>[];
        armorBreak: number;
        removal: number;
        detection: number;
        removalAndDetection: number;
    }>;
    approachSuccess: number;
    conditional: true;
    actorCarriesBall: boolean;
    bribes: number | null;
    policies: readonly Readonly<{
        useBribe: boolean;
        ejection: number;
        expectedBribes: number;
    }>[];
}>;
export declare function bribeContext(d: Drive, match?: MatchContext): Readonly<{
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
    actor: number | null;
    available: boolean;
    stock: number | null;
    success: number;
    carrier: boolean;
}>;
export declare function compareBribe(available: boolean, ejected: RetryInterval | null, saved: RetryInterval | null, cost: RetryInterval | null): Readonly<{
    useBribe: boolean | null;
    status: "selected" | "defer";
    complete: boolean;
    values: readonly Readonly<{
        useBribe: boolean;
        interval: Readonly<{
            lower: number;
            upper: number;
        }> | null;
    }>[];
}>;
export {};
