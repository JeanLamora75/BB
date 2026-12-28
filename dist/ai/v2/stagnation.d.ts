import type { TacticalView } from '../paths.js';
export type StagnationMemory = Readonly<{
    half: number;
    side: 0 | 1;
    turn: number;
    distance: number;
    stalledTurns: number;
}>;
export declare function observeStagnation(previous: StagnationMemory | null, view: TacticalView): StagnationMemory | null;
export declare function stagnationLevel(memory: StagnationMemory | null): 'normal' | 'warning' | 'persistent' | 'critical';
