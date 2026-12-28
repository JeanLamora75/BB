import { Rng } from '../index.js';
export class ProjectionDrawRequired extends Error {
    domain;
    constructor(domain) {
        super('Projection draw required');
        this.domain = domain;
    }
}
export class ProjectionDrawLimit extends Error {
}
export class ScriptedProjectionRng extends Rng {
    maxDraws;
    #cursor = 0;
    #script;
    constructor(script, maxDraws) {
        super([1, 0, 0, 0]);
        this.maxDraws = maxDraws;
        if (!Number.isSafeInteger(maxDraws) || maxDraws < 0)
            throw new RangeError('Invalid draw limit');
        this.#script = script.map(d => Object.freeze({ ...d }));
    }
    get consumedDraws() { return this.#cursor; }
    uniform(n) {
        if (!Number.isSafeInteger(n) || n < 1 || n > 0x100000000)
            throw new RangeError('Invalid draw domain');
        if (this.#cursor >= this.maxDraws)
            throw new ProjectionDrawLimit('Projection draw limit');
        const d = this.#script[this.#cursor];
        if (!d)
            throw new ProjectionDrawRequired(n);
        if (d.domain !== n || !Number.isSafeInteger(d.value) || d.value < 0 || d.value >= n)
            throw new Error('Projection script mismatch');
        this.#cursor++;
        return d.value;
    }
    next() { throw new Error('Raw RNG unsupported in projection'); }
    state() { throw new Error('Scripted RNG has no live state'); }
    assertConsumed() { if (this.#cursor !== this.#script.length)
        throw new Error('Unused projection draws'); }
}
