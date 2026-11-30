/** Experimental percentile bootstrap. Resampling unit is a complete seed block,
 * never an individual match. Independent analysis PRNG, no simulation RNG access. */
export const BOOTSTRAP_VERSION = 'bb-block-percentile-v1';
export const BOOTSTRAP_REPLICATES = 4000;
export const MIN_BOOTSTRAP_BLOCKS = 5;
export function blockInterval(means, seed) {
    if (means.some(n => !Number.isFinite(n)))
        throw Error('Moyenne de bloc invalide');
    if (means.length < MIN_BOOTSTRAP_BLOCKS)
        return null;
    // Independent mixed counter generator; rejection avoids modulo bias.
    let state = seed >>> 0;
    const next = () => { state = (state + 0x9e3779b9) >>> 0; let x = state; x = Math.imul(x ^ (x >>> 16), 0x21f0aaad); x = Math.imul(x ^ (x >>> 15), 0x735a2d97); return (x ^ (x >>> 15)) >>> 0; };
    const limit = Math.floor(0x100000000 / means.length) * means.length;
    const index = () => { let n = next(); while (n >= limit)
        n = next(); return n % means.length; };
    const samples = [];
    for (let r = 0; r < BOOTSTRAP_REPLICATES; r++) {
        let total = 0;
        for (let j = 0; j < means.length; j++)
            total += means[index()];
        samples.push(total / means.length);
    }
    samples.sort((a, b) => a - b);
    const quantile = (p) => { const pos = (samples.length - 1) * p, i = Math.floor(pos); return samples[i] + (samples[Math.min(i + 1, samples.length - 1)] - samples[i]) * (pos - i); };
    return { method: BOOTSTRAP_VERSION, replicates: BOOTSTRAP_REPLICATES, blocks: means.length, estimate: means.reduce((a, b) => a + b, 0) / means.length, lower: quantile(.025), upper: quantile(.975), confidence: .95 };
}
