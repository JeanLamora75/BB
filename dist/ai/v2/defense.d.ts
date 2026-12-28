import { SearchBudget, type Path, type TacticalView } from '../paths.js';
export type DefensiveThreat = Readonly<{
    carrierId: number;
    carrierCell: number;
    goalX: number;
    distance: number;
    opponentTurnsRemaining: number | null;
    optimisticHorizon: number | null;
    urgency: 'immediate' | 'within-half' | 'beyond-horizon' | 'unknown';
    adjacentDefenders: readonly number[];
    forwardCells: readonly number[];
    uncoveredForwardCells: readonly number[];
}>;
export declare function analyzeThreat(view: TacticalView): DefensiveThreat | null;
export declare function analyzeGlobalThreat(view: TacticalView): {
    carrier: Readonly<{
        carrierId: number;
        carrierCell: number;
        goalX: number;
        distance: number;
        opponentTurnsRemaining: number | null;
        optimisticHorizon: number | null;
        urgency: "immediate" | "within-half" | "beyond-horizon" | "unknown";
        adjacentDefenders: readonly number[];
        forwardCells: readonly number[];
        uncoveredForwardCells: readonly number[];
    }>;
    receivers: {
        player: number;
        cell: number;
        distance: number;
        reach: number;
        advanced: boolean;
        scoringReach: boolean;
        marked: boolean;
    }[];
    lanes: {
        cell: number;
        distance: number;
        coverage: number;
        occupiedByDefender: boolean;
        occupiedByOpponent: boolean;
    }[];
} | null;
export type DefensiveDecision = {
    kind: 'block';
    intention: 'ATTACK_CARRIER' | 'ATTRITION_BLOCK';
    player: number;
    target: number;
    success: number;
    turnover: number;
} | {
    kind: 'blitz';
    intention: 'ATTACK_CARRIER';
    path: Path;
    target: number;
    success: number;
    turnover: number;
} | {
    kind: 'move';
    intention: 'PRESSURE_CARRIER' | 'CONTAIN_ADVANCE' | 'PREVENT_SCORE' | 'SUPPORT_BLOCK' | 'BUILD_SCREEN' | 'MARK_RECEIVER' | 'COVER_PASS' | 'REPOSITION' | 'STAND_UP';
    path: Path;
    gain: number;
    supportFor?: number;
} | {
    kind: 'end';
    reason: 'blocked' | 'unsupported-context' | 'budget-exhausted' | 'no-useful-action';
};
export declare function carrierBlockOdds(view: TacticalView, p: TacticalView['players'][number], carrier: TacticalView['players'][number]): {
    success: number;
    turnover: number;
};
export declare function canAffectLocalDefense(p: TacticalView['players'][number], relevant: ReadonlySet<number>): boolean;
export declare function prioritizeDefense(urgent: boolean, protectLead: boolean, attack: Extract<DefensiveDecision, {
    kind: 'block' | 'blitz';
}> | undefined, local: Extract<DefensiveDecision, {
    kind: 'move';
}> | undefined, receiver: Extract<DefensiveDecision, {
    kind: 'move';
}> | undefined, screen: Extract<DefensiveDecision, {
    kind: 'move';
}> | undefined, support: Extract<DefensiveDecision, {
    kind: 'move';
}> | undefined): DefensiveDecision | undefined;
export declare function defensivePreferences(view: TacticalView): Readonly<{
    strategyId: string;
    preferredFlank: "left" | "right" | null;
    parameters: import("../tactics.js").TacticalParameters;
}> | null;
export declare function defensiveLaneWeight(view: TacticalView, at: number, distance: number, carrierDistance: number): number;
export declare function tacticalDefenseOrder(view: TacticalView): 'screen' | 'receiver' | 'pressure' | null;
export declare function chooseDefense(view: TacticalView, budget: SearchBudget, allowSupport?: boolean): DefensiveDecision;
