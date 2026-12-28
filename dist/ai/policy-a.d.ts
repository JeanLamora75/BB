import { type FallbackReport } from './fallback.js';
import { type Side } from '../index.js';
import type { Drive } from '../match/drive.js';
import { SearchBudget, type TacticalView, type Path, type MatchContext } from './paths.js';
export type Decision = {
    kind: 'move';
    path: Path;
    value: number;
} | {
    kind: 'block';
    player: number;
    target: number;
    value: number;
} | {
    kind: 'blitz';
    path: Path;
    target: number;
    value: number;
} | {
    kind: 'move-pass';
    path: Path;
    target: number;
    value: number;
} | {
    kind: 'pass' | 'handoff' | 'foul';
    player: number;
    target: number;
    value: number;
} | {
    kind: 'end';
    value: 0;
};
export declare function immediateScoringCarrier(v: TacticalView): number | null;
export type CoordinationDiagnostic = {
    attempted: boolean;
    reason: string;
    routes: number;
    supports: number;
    checked: number;
    rejected: Record<string, number>;
    selected: boolean;
};
export declare function candidates(v: TacticalView, budget: SearchBudget, coordination?: CoordinationDiagnostic): Decision[];
export declare function coordinatedAdvance(v: TacticalView, options: readonly Decision[], budget: SearchBudget, audit?: CoordinationDiagnostic): Decision | null;
export declare function offensivePreparation(v: TacticalView, preparation: Decision, contact: Decision): boolean;
export declare function recoveryPreparation(v: TacticalView, preparation: Decision, recovery: Decision): boolean;
export declare function immediateQuota(v: TacticalView, budget: SearchBudget): number;
export declare function immediateCandidates(v: TacticalView, budget: SearchBudget, coordination?: CoordinationDiagnostic): Decision[];
export declare function chooseA(v: TacticalView, budget: SearchBudget): Decision;
export declare function settleDice(d: Drive, match?: MatchContext, actionValue?: number): void;
export declare function choosePush(v: TacticalView, attacker: number, defender: number, defenderDown?: boolean): number[];
export declare function resolveBlockA(d: Drive, match?: MatchContext, actionValue?: number): void;
export type TurnResult = {
    side: Side;
    expanded: number;
    actions: number;
    ended: boolean;
    reason: 'end-turn' | 'turnover' | 'score' | 'phase-change' | 'blocked';
};
export declare function playTurn(d: Drive, budget: SearchBudget, ceiling: number, choose: (v: TacticalView, b: SearchBudget) => Decision, onFallback?: (report: FallbackReport) => void, match?: MatchContext): TurnResult;
export declare function playTurnA(d: Drive, budget?: SearchBudget): TurnResult;
