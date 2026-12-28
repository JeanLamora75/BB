import { Rng } from '../index.js';
export type ScriptDraw = Readonly<{
    domain: number;
    value: number;
}>;
export declare class ProjectionDrawRequired extends Error {
    readonly domain: number;
    constructor(domain: number);
}
export declare class ProjectionDrawLimit extends Error {
}
export declare class ScriptedProjectionRng extends Rng {
    #private;
    readonly maxDraws: number;
    constructor(script: readonly ScriptDraw[], maxDraws: number);
    get consumedDraws(): number;
    uniform(n: number): number;
    next(): number;
    state(): number[];
    assertConsumed(): void;
}
