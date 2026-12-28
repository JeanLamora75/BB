import type { Drive } from '../../match/drive.js';
import { type Path, type MatchContext } from '../paths.js';
import type { DefensiveDecision } from './defense.js';
import type { OffensiveDecision } from './offense.js';
export type ExecutionResult = Readonly<{
    reason: 'completed' | 'invalidated' | 'blocked' | 'turnover' | 'score' | 'phase-change';
    steps: number;
}>;
export declare function settleMovement(d: Drive, intention: string, match?: MatchContext): void;
export declare function validStep(d: Drive, path: Path, step: Path['steps'][number]): boolean;
export declare function executeOffensiveMove(d: Drive, decision: Extract<OffensiveDecision | DefensiveDecision, {
    kind: 'move' | 'blitz';
}>, match?: MatchContext): ExecutionResult;
export declare function executeDefensiveBlock(d: Drive, decision: Extract<OffensiveDecision | DefensiveDecision, {
    kind: 'block';
}>, match?: MatchContext): ExecutionResult;
export declare function resolveCarrierBlock(d: Drive, v: ReturnType<Drive['tacticalView']>, a: ReturnType<Drive['tacticalView']>['players'][number], b: ReturnType<Drive['tacticalView']>['players'][number], match: MatchContext | undefined, intention: string): void;
export declare function executeTransfer(d: Drive, decision: import('./transfer.js').TransferDecision, match?: MatchContext): ExecutionResult;
