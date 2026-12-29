import { SearchBudget } from '../paths.js';
import { DecisionPathCache } from './path-cache.js';
import { buildTacticalMap } from './tactical-map.js';
import { buildReachMap } from './reach-map.js';
import { buildThreatMap, projectOpponent } from './threat-map.js';
import { buildControlMap } from './control-map.js';
import { buildCorridorMap } from './corridor-map.js';
function coverage(map) {
    const counts = { reachable: 0, unknown: 0, notFound: 0, ineligible: 0 };
    for (const p of map?.players ?? [])
        for (const c of p.cells) {
            if (c.status === 'not-found')
                counts.notFound++;
            else
                counts[c.status]++;
        }
    return Object.freeze({ ...counts, available: map !== null, truncated: map?.truncated ?? false });
}
// One immutable view per decision. Discard this session after any real action.
// The first request fixes the search allowance; later anchors reuse the maps.
export class TacticalSnapshotSession {
    view;
    ledger;
    cache;
    base;
    corridors = new Map();
    hits = 0;
    constructor(view, budget, ledger, missions) {
        this.view = view;
        this.ledger = ledger;
        this.cache = new DecisionPathCache(ledger);
        const before = budget.used, allowance = budget.remaining;
        const geometry = buildTacticalMap(view), projected = projectOpponent(view);
        const ownBudget = new SearchBudget(projected ? Math.ceil(allowance / 2) : allowance);
        const own = buildReachMap(view, ownBudget, this.cache, missions);
        for (let i = 0; i < ownBudget.used; i++)
            budget.take();
        const threat = buildThreatMap(view, budget, this.cache, projected);
        const control = buildControlMap(view, view.side === 0 ? [own, threat.reach] : [threat.reach, own], geometry);
        this.base = Object.freeze({ geometry, own, threat, control, missions: Object.freeze([...(missions ?? new Map())].map(([player, targets]) => Object.freeze({ player, targets: Object.freeze([...targets]) }))), diagnostics: Object.freeze({
                allowance, used: budget.used - before, remaining: budget.remaining,
                own: coverage(own), opponent: coverage(threat.reach), threatContext: threat.context,
                threatTruncated: threat.truncated, blitzCandidates: threat.blitzes.length,
                pathCacheHits: this.cache.hits, pathCacheMisses: this.cache.misses, savedExpansions: this.cache.savedExpansions,
                geometryBuilds: 1, controlBuilds: 1
            }) });
    }
    snapshot(anchor) {
        let corridor = this.corridors.get(anchor);
        if (corridor)
            this.hits++;
        else {
            corridor = buildCorridorMap(this.view, anchor, this.base.own, this.base.control);
            if (!this.ledger || this.ledger.take('cacheEntries'))
                this.corridors.set(anchor, corridor);
        }
        return Object.freeze({ ...this.base, corridor, diagnostics: Object.freeze({ ...this.base.diagnostics, corridorBuilds: this.corridors.size, corridorCacheHits: this.hits }) });
    }
}
