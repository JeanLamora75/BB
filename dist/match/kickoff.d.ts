import { type Weather } from './rules.js';
import type { Rng } from '../index.js';
type Pair = readonly [number, number];
type Dice = Pick<Rng, 'die' | 'uniform'>;
export type KickEffect = {
    kind: 'bribe';
    amount: Pair;
} | {
    kind: 'riot';
    roll: number;
} | {
    kind: 'perfect-defence' | 'high-kick' | 'quick-snap' | 'blitz';
} | {
    kind: 'extra-reroll';
    amount: Pair;
    rolls: Pair;
} | {
    kind: 'weather';
    weather: Weather;
    gust: boolean;
    rolls: Pair;
} | {
    kind: 'rock';
    targets: readonly {
        id: number;
        injury: Pair;
    }[];
    rolls: Pair;
} | {
    kind: 'invasion';
    targets: readonly number[];
    rolls: readonly {
        id: number;
        roll: number;
    }[];
};
export interface KickContext {
    readonly fame: Pair;
    readonly onPitch: readonly [readonly number[], readonly number[]];
    readonly assistants: Pair;
    readonly cheerleaders: Pair;
    readonly receivingTurns: number;
    readonly turnsPerHalf?: number;
}
export declare function resolveKickEffect(sum: number, c: KickContext, rng: Dice): KickEffect;
export declare function recoveryAtRestart(ko: readonly number[], onPitch: readonly number[], w: Weather, rng: Dice): {
    heat: {
        id: number;
        roll: number;
    }[];
    recovery: {
        id: number;
        roll: number;
    }[];
    unavailable: number[];
    returned: number[];
};
export {};
