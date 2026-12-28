import { DecisionPathCache } from './path-cache.js';
import { SearchBudget, type Path, type TacticalView } from '../paths.js';
import { type TransferDecision } from './transfer.js';
import { type BreachAttack } from './breach.js';
export type OffensiveDecision = BreachAttack | TransferDecision | {
    kind: 'move';
    intention: 'SCORE' | 'RECOVER_BALL' | 'ADVANCE_BALL' | 'PROTECT_BALL' | 'CLEAR_CORRIDOR' | 'PREPARE_RECEIVER' | 'PREPARE_BREACH';
    path: Path;
    horizon: number | null;
    exposure: number;
    supportFor?: number;
    breachTarget?: number;
} | {
    kind: 'end';
    reason: 'blocked' | 'unsupported-context' | 'budget-exhausted' | 'no-useful-action';
};
export declare function chooseOffense(view: TacticalView, budget: SearchBudget, allowSupport?: boolean, cache?: DecisionPathCache, preferredBreach?: {
    attacker: number;
    target: number;
}, preferredReceiver?: number, preferredCorridor?: number, exploitOpening?: boolean, stalledTurns?: number, exploitReception?: boolean, allowRedistribution?: boolean): OffensiveDecision;
