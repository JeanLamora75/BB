import { CELLS, coords, SKILLS } from '../../index.js';
import { eligible, SearchBudget } from '../paths.js';
import { DecisionPathCache } from './path-cache.js';
// Current side only. Fixed-board conditional movement estimates, not an
// exhaustive legality proof. No team rerolls or opponent-turn projection.
export function buildReachMap(view, budget, cache = new DecisionPathCache(), missions) {
    const before = budget.used;
    const units = view.players.filter(p => p.side === view.side && p.cell !== null).sort((a, b) => a.id - b.id);
    const canMove = (p) => eligible(view, p) && view.activation?.action !== 'block' && !(p.status === 'prone' && (p.player.profile.ma < 3 || (view.activation?.id === p.id && p.spent !== 0)));
    let remaining = units.filter(canMove).length;
    const players = units.map(p => {
        const active = canMove(p);
        const profile = p.player.profile;
        const [x, y] = coords(p.cell);
        const allowance = Math.max(0, profile.ma + (profile.skills.includes(SKILLS.Sprint) ? 3 : 2) - (view.activation?.id === p.id ? p.spent : 0) - (p.status === 'prone' ? 3 : 0));
        const local = new SearchBudget(active ? Math.floor(budget.remaining / remaining) : 0);
        if (active)
            remaining--;
        const targets = missions?.get(p.id);
        const result = active ? (targets?.length ? cache.search(view, p.id, local, false, 'support', targets) : cache.search(view, p.id, local, false, 'local')) : { paths: [], expanded: 0, exhausted: false };
        for (let i = 0; i < local.used; i++)
            budget.take();
        const byCell = new Map();
        for (const path of result.paths) {
            const copy = Object.freeze({ ...path, steps: Object.freeze(path.steps.map(s => Object.freeze({ ...s }))) });
            const list = byCell.get(path.destination) ?? [];
            list.push(copy);
            byCell.set(path.destination, list);
        }
        const cells = Array.from({ length: CELLS }, (_, at) => {
            const [u, v] = coords(at);
            const theoretical = Math.max(Math.abs(x - u), Math.abs(y - v)) <= allowance;
            const paths = Object.freeze(byCell.get(at) ?? []);
            return Object.freeze({ at, theoretical, status: !active ? 'ineligible' : paths.length ? 'reachable' : result.exhausted && theoretical ? 'unknown' : 'not-found', paths });
        });
        return Object.freeze({ player: p.id, cells: Object.freeze(cells), exhausted: result.exhausted });
    });
    return Object.freeze({ players: Object.freeze(players), expanded: budget.used - before, truncated: players.some(p => p.exhausted) });
}
