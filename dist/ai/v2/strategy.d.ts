import type { TacticalContextV2 } from './context.js';
export declare function strategicPolicy(c: Pick<TacticalContextV2, 'turnsRemaining' | 'scoreMargin'>): {
    accelerate: boolean;
    scoreMinimum: number;
    advanceMinimum: number;
    recoveryMinimum: number;
    attackMinimum: number;
    turnoverMaximum: number;
    allowPreparation: boolean;
};
