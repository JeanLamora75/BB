/** Experimental percentile bootstrap. Resampling unit is a complete seed block,
 * never an individual match. Independent analysis PRNG, no simulation RNG access. */
export declare const BOOTSTRAP_VERSION = "bb-block-percentile-v1";
export declare const BOOTSTRAP_REPLICATES = 4000;
export declare const MIN_BOOTSTRAP_BLOCKS = 5;
export type Interval = {
    method: typeof BOOTSTRAP_VERSION;
    replicates: number;
    blocks: number;
    estimate: number;
    lower: number;
    upper: number;
    confidence: 0.95;
};
export declare function blockInterval(means: readonly number[], seed: number): Interval | null;
