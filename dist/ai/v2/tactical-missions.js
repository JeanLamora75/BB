import { coords, neighbors } from '../../index.js';
import { eligible, zones } from '../paths.js';
export function assignTacticalMissions(view, budget) {
    const ball = view.ball, holder = ball.kind === 'held' ? view.players.find(p => p.id === ball.player) : undefined;
    const anchor = holder?.cell ?? (ball.kind === 'loose' ? ball.cell : null);
    const coordinates = new Map();
    const position = (cell) => { let point = coordinates.get(cell); if (point === undefined) {
        point = coords(cell);
        coordinates.set(cell, point);
    } return point; };
    const distance = (a, b) => { const [x, y] = position(a), [u, v] = position(b); return Math.max(Math.abs(x - u), Math.abs(y - v)); };
    // Standing up consumes movement before a prone player can approach a mission.
    const approachCost = (p) => anchor === null ? 0 : distance(p.cell, anchor) + (p.status === 'prone' ? 3 : 0);
    const movementAvailable = (p) => p.player?.profile ? Math.max(0, p.player.profile.ma - (view.activation ? p.spent : 0) - (p.status === 'prone' ? 3 : 0)) : Infinity;
    const approachDeficit = (p) => anchor === null ? 0 : Math.max(0, distance(p.cell, anchor) - (holder?.side === view.side ? 2 : 1) - movementAvailable(p));
    const actors = view.players.filter(p => eligible(view, p)).sort((a, b) => approachDeficit(a) - approachDeficit(b) || approachCost(a) - approachCost(b) || a.id - b.id);
    const enemy = view.side === 0 ? 1 : 0;
    // Assign distinct primary destinations on the current board before searching.
    const missions = new Map();
    const claimed = new Set();
    if (anchor !== null && holder) {
        const own = holder.side === view.side;
        const [hx] = position(anchor);
        const direction = view.attackX > hx ? 1 : -1;
        const adjacent = neighbors(anchor);
        const ring = own ? [...new Set(adjacent.flatMap(c => neighbors(c)))].filter(c => distance(c, anchor) === 2) : [];
        // Offensive depth is only needed after the protection roles are filled.
        let depth;
        const forwardOptions = () => depth ?? (depth = [...new Set(ring.flatMap(c => neighbors(c)).flatMap(c => neighbors(c)))].filter(c => distance(c, anchor) >= 3 && distance(c, anchor) <= 4 && (position(c)[0] - hx) * direction > 0));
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
            const options = own ? (protection ? ring : forwardOptions()) : adjacent;
            // Visit destinations in preference order and stop at the first feasible one.
            const ranked = options.map(cell => ({ cell, distance: distance(origin, cell), goalDistance: Math.abs(position(cell)[0] - view.attackX) }))
                .sort((a, b) => a.distance - b.distance || a.goalDistance - b.goalDistance || a.cell - b.cell);
            let target;
            for (const { cell: c } of ranked) {
                if (budget && !budget.take('checks'))
                    break;
                if (!claimed.has(c) && !occupied(c, actor.id) && (own ? enemyZones(c) === 0 : enemyZones(c) <= 1)) {
                    target = c;
                    break;
                }
            }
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
