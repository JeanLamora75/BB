import { type Rng } from '../index.js';
import { type Weather } from './rules.js';
export type PassRange = 'quick' | 'short' | 'long' | 'bomb';
export type RangeLimits = readonly [number, number, number, number];
export declare function passRange(from: number, to: number, limits: RangeLimits): PassRange | null;
export declare function passModifier(range: PassRange, zones: number, w: Weather): number;
export declare function passThreshold(ag: number, range: PassRange, zones: number, w: Weather): number;
export type ScatterStep = {
    from: number;
    direction: number;
    x: number;
    y: number;
    to: number | null;
};
export declare function scatterPass(target: number, rng: Pick<Rng, 'uniform'>): readonly ScatterStep[];
export type PassOutcome = 'accurate' | 'inaccurate' | 'fumble';
export declare function classifyPass(ag: number, roll: number, range: PassRange, zones: number, w: Weather): PassOutcome;
export declare function interceptionThreshold(ag: number, zones: number, w: Weather): number;
export interface Interceptor {
    readonly id: number;
    readonly side: 0 | 1;
    readonly cell: number | null;
    readonly tackle: boolean;
}
export declare function interceptionCandidates(from: number, to: number, side: 0 | 1, players: readonly Interceptor[], width: number): number[];
export declare function resolvePassRoll(ag: number, range: PassRange, zones: number, w: Weather, rng: Pick<Rng, 'die'>, interceptor?: {
    ag: number;
    zones: number;
}): {
    kind: 'intercepted';
    interceptionRoll: number;
} | {
    kind: PassOutcome;
    interceptionRoll: number | null;
    passRoll: number;
};
export declare const EXPERIMENTAL_RULER: Readonly<{
    id: "bb-lab-ruler-v1";
    qualified: false;
    limits: readonly [4.5, 7.5, 10.5, 13.5];
    width: 1;
}>;
export declare const HISTORICAL_PASS_CHART: Readonly<{
    id: "historical-chart-v1";
    qualified: false;
    interceptionWidth: 1;
}>;
export declare function historicalPassRange(from: number, to: number): PassRange | null;
