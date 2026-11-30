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
    kind: 'pass' | 'handoff' | 'foul';
    player: number;
    target: number;
    value: number;
} | {
    kind: 'end';
    value: 0;
};
export declare function candidates(v: TacticalView, budget: SearchBudget): Decision[];
export declare function chooseA(v: TacticalView, budget: SearchBudget): Decision;
export declare function settleDice(d: Drive, match?: MatchContext, actionValue?: number): void;
export type TurnResult = {
    side: Side;
    expanded: number;
    actions: number;
    ended: boolean;
    reason: 'end-turn' | 'turnover' | 'score' | 'phase-change' | 'blocked';
};
export declare function playTurn(d: Drive, budget: SearchBudget, ceiling: number, choose: (v: TacticalView, b: SearchBudget) => Decision, onFallback?: (report: FallbackReport) => void, match?: MatchContext): TurnResult;
export declare function playTurnA(d: Drive, budget?: SearchBudget): TurnResult;
