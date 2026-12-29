import { coords, neighbors } from '../../index.js';
import { eligible, zones } from '../paths.js';
export function assignTacticalMissions(view, budget) {
    const ball = view.ball, holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const anchor = holder?.cell ?? (ball.kind === 'loose' ? ball.cell : null);
    const distance = (a, b) => { const [x, y] = coords(a), [u, v] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
    const actors = view.players.filter(p => eligible(view, p)).sort((a, b) => (anchor === null ? 0 : distance(a.cell, anchor) - distance(b.cell, anchor)) || a.id - b.id);
    const enemy = view.side === 0 ? 1 : 0;
    // Assign distinct primary destinations on the current board before searching.
    const missions = new Map();
    const claimed = new Set();
    if (anchor !== null && holder) {
        const own = holder.side === view.side;
        const [hx] = coords(anchor);
        const direction = view.attackX > hx ? 1 : -1;
        const ring = [...new Set(neighbors(anchor).flatMap(c => neighbors(c)))].filter(c => distance(c, anchor) === 2);
        const depth = [...new Set(ring.flatMap(c => neighbors(c)).flatMap(c => neighbors(c)))].filter(c => distance(c, anchor) >= 3 && distance(c, anchor) <= 4 && (coords(c)[0] - hx) * direction > 0);
        // Enemy zones are invariant across assignments on this board.
        const zoneCache = new Map();
        const enemyZones = (cell) => {
            const cached = zoneCache.get(cell);
            if (cached !== undefined)
                return cached;
            const count = zones(view, enemy, cell);
            zoneCache.set(cell, count);
            return count;
        };
        // Index occupants once, retaining the actor-exclusion semantics.
        const occupants = new Map();
        for (const p of view.players) {
            if (p.cell === null)
                continue;
            const ids = occupants.get(p.cell) ?? [];
            ids.push(p.id);
            occupants.set(p.cell, ids);
        }
        const occupied = (cell, actor) => occupants.get(cell)?.some(id => id !== actor) ?? false;
        let protectors = 0;
        for (const actor of actors) {
            if (actor.id === holder.id)
                continue;
            if (budget && budget.remaining('checks') === 0)
                break;
            const origin = actor.cell;
            const protection = own && protectors < 4;
            const options = own ? (protection ? ring : depth) : neighbors(anchor);
            const feasible = [];
            for (const c of options) {
                if (budget && !budget.take('checks'))
                    break;
                if (!claimed.has(c) && !occupied(c, actor.id) && (own ? enemyZones(c) === 0 : enemyZones(c) <= 1))
                    feasible.push(c);
            }
            const ranked = feasible.sort((a, b) => distance(origin, a) - distance(origin, b) || Math.abs(coords(a)[0] - view.attackX) - Math.abs(coords(b)[0] - view.attackX) || a - b);
            const target = ranked[0];
            if (target === undefined)
                continue;
            claimed.add(target);
            missions.set(actor.id, [target]);
            if (protection)
                protectors++;
        }
    }
    return missions;
}
