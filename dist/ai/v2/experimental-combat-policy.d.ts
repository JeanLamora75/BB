import type { CombatPolicy } from './combat-policy.js';
export declare const RESOURCE_COSTS: Readonly<{
    reroll: 0.35;
    bribe: 0.35;
    attrition: 0.4;
}>;
export declare function blockRetryWorthwhile(current: number, expected: number, lastTurn: boolean, stock: number | null): boolean;
export declare function chooseBlockAlternative<T extends {
    index: number;
    follow: boolean;
}>(choices: readonly T[], score: (c: T) => number, attackerChooses: boolean): T | undefined;
export declare const experimentalCombatPolicy: CombatPolicy;
