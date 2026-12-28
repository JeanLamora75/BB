export const COMPUTATION_KINDS = ['paths', 'candidates', 'checks', 'replays', 'draws', 'nodes', 'states', 'cacheEntries'];
const zero = () => Object.fromEntries(COMPUTATION_KINDS.map(k => [k, 0]));
function validate(n) { if (!Number.isSafeInteger(n) || n < 0)
    throw new RangeError('Invalid computation allowance'); }
export class ComputationBudget {
    release;
    spent = zero();
    reserved = zero();
    denied = zero();
    limits;
    closed = false;
    children = 0;
    constructor(limits, release) {
        this.release = release;
        for (const k of COMPUTATION_KINDS)
            validate(limits[k]);
        this.limits = Object.freeze({ ...limits });
    }
    remaining(k) { return this.limits[k] - this.spent[k] - this.reserved[k]; }
    take(k, n = 1) {
        validate(n);
        if (this.closed)
            throw new Error('Closed computation budget');
        if (n > this.remaining(k)) {
            this.denied[k]++;
            return false;
        }
        this.spent[k] += n;
        return true;
    }
    takeAll(request) {
        if (this.closed)
            throw new Error('Closed computation budget');
        for (const k of COMPUTATION_KINDS)
            validate(request[k] ?? 0);
        const denied = COMPUTATION_KINDS.filter(k => (request[k] ?? 0) > this.remaining(k));
        if (denied.length) {
            for (const k of denied)
                this.denied[k]++;
            return false;
        }
        for (const k of COMPUTATION_KINDS)
            this.spent[k] += request[k] ?? 0;
        return true;
    }
    child(request) {
        if (this.closed)
            throw new Error('Closed computation budget');
        const allowance = zero();
        for (const k of COMPUTATION_KINDS) {
            const n = request[k] ?? 0;
            validate(n);
            allowance[k] = Math.min(n, this.remaining(k));
        }
        for (const k of COMPUTATION_KINDS)
            this.reserved[k] += allowance[k];
        this.children++;
        return new ComputationBudget(allowance, (used, denied) => {
            for (const k of COMPUTATION_KINDS) {
                this.reserved[k] -= allowance[k];
                this.spent[k] += used[k];
                this.denied[k] += denied[k];
            }
            this.children--;
        });
    }
    close() {
        if (this.closed)
            return;
        if (this.children)
            throw new Error('Outstanding child budgets');
        this.closed = true;
        this.release?.(Object.freeze({ ...this.spent }), Object.freeze({ ...this.denied }));
    }
    snapshot() {
        const remaining = zero();
        for (const k of COMPUTATION_KINDS)
            remaining[k] = this.remaining(k);
        return Object.freeze({ limits: this.limits, used: Object.freeze({ ...this.spent }), reserved: Object.freeze({ ...this.reserved }), remaining: Object.freeze(remaining), denied: Object.freeze({ ...this.denied }), closed: this.closed });
    }
}
// Timing is diagnostic only; callers supply a monotonic clock.
export class ComputationMetrics {
    now;
    phases = new Map();
    constructor(now) {
        this.now = now;
    }
    measure(phase, run) {
        const start = this.now();
        try {
            return run();
        }
        finally {
            const elapsed = this.now() - start;
            const old = this.phases.get(phase) ?? { calls: 0, elapsed: 0 };
            this.phases.set(phase, { calls: old.calls + 1, elapsed: old.elapsed + Math.max(0, elapsed) });
        }
    }
    snapshot() { return Object.freeze(Object.fromEntries([...this.phases].map(([k, v]) => [k, Object.freeze({ ...v })]))); }
}
