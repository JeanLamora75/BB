import { findPaths } from '../paths.js';
// Views must remain unchanged for the lifetime of this decision-local cache.
// Projected boards have distinct identities. Never retain across real actions.
export class DecisionPathCache {
    ledger;
    constructor(ledger) {
        this.ledger = ledger;
    }
    entries = new WeakMap();
    missCount = 0;
    hitCount = 0;
    savedCount = 0;
    get misses() { return this.missCount; }
    get hits() { return this.hitCount; }
    get savedExpansions() { return this.savedCount; }
    search(view, id, budget, conservative = false, orientation = 'objective', targets = []) {
        const limit = budget.remaining;
        let board = this.entries.get(view);
        if (!board) {
            board = new Map();
            this.entries.set(view, board);
        }
        const key = JSON.stringify([id, conservative, orientation, targets]);
        let results = board.get(key);
        if (!results) {
            results = new Map();
            board.set(key, results);
        }
        const cached = results.get(limit) ?? [...results.values()].find(r => !r.exhausted && r.expanded <= limit);
        if (cached) {
            this.hitCount++;
            this.savedCount += cached.expanded;
            return { ...cached, expanded: 0 };
        }
        this.missCount++;
        const result = findPaths(view, id, budget, conservative, orientation, targets);
        if (!this.ledger || this.ledger.take('cacheEntries'))
            results.set(limit, result);
        return result;
    }
}
