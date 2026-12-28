import { neighbors } from '../../index.js';
import { zones } from '../paths.js';
import { interceptionCandidates, interceptionThreshold, HISTORICAL_PASS_CHART } from '../../match/pass.js';
import { validMacroPath } from './macro-actions.js';
import { defensiveContext } from './defensive-context.js';
export function defensiveReceivers(view, actions, limit = 64) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid receiver budget');
    const context = defensiveContext(view);
    const carrier = context.carrier;
    const targets = carrier ? context.receivers.map(r => ({ ...r, handoff: neighbors(carrier.cell).includes(r.cell) })) : [];
    const assess = (v, r) => {
        const ids = carrier && r.passRange !== null ? interceptionCandidates(carrier.cell, r.cell, context.enemy, v.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, tackle: p.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth) : [];
        const interceptors = ids.flatMap(id => {
            const p = v.players.find(p => p.id === id);
            if (!p || p.cell === null)
                return [];
            const threshold = interceptionThreshold(p.player.profile.ag, zones(v, context.enemy, p.cell), v.weather);
            return [{ player: id, threshold, successWithoutReroll: (7 - threshold) / 6 }];
        });
        return { marks: zones(v, v.side, r.cell), interceptors, best: Math.max(0, ...interceptors.map(i => i.successWithoutReroll)) };
    };
    const baseline = targets.map(r => assess(view, r));
    const intents = [];
    let checked = 0, truncated = false;
    if (context.normal && carrier && targets.length) {
        const groups = new Map();
        for (const a of actions)
            if (a.kind === 'move' && a.player === a.path.player && !a.path.hasBall && validMacroPath(view, a.path)) {
                const g = groups.get(a.player) ?? [];
                g.push(a);
                groups.set(a.player, g);
            }
        const ordered = [];
        const max = Math.max(0, ...Array.from(groups.values(), g => g.length));
        for (let i = 0; i < max; i++)
            for (const g of groups.values())
                if (g[i])
                    ordered.push(g[i]);
        for (const a of ordered) {
            if (checked >= limit) {
                truncated = true;
                break;
            }
            checked++;
            const projected = { ...view, players: view.players.map(p => p.id === a.player ? { ...p, cell: a.path.destination, status: 'standing' } : p) };
            const changes = targets.map((r, i) => ({ receiver: r.player, urgent: r.deadline.urgency === 'immediate', before: baseline[i], after: assess(projected, r), passRange: r.passRange, handoff: r.handoff }));
            const roles = [];
            if (changes.some(c => c.after.marks > c.before.marks && c.before.marks === 0))
                roles.push('mark-receiver');
            if (changes.some(c => c.after.marks > c.before.marks && c.before.marks > 0))
                roles.push('reinforce-mark');
            if (changes.some(c => c.after.best > c.before.best))
                roles.push('cover-pass');
            if (changes.some(c => c.urgent && (c.after.marks > c.before.marks || c.after.best > c.before.best)))
                roles.push('urgent-receiver');
            if (changes.some(c => c.handoff && c.after.marks > c.before.marks))
                roles.push('cover-handoff');
            if (roles.length)
                intents.push(Object.freeze({ action: a, roles: Object.freeze(roles), changes: Object.freeze(changes), lostLanes: a.destination?.defense?.lostLanes ?? null, conditional: true }));
        }
    }
    return Object.freeze({ intents: Object.freeze(intents), diagnostics: Object.freeze({ checked, truncated, targets: targets.length, chartQualified: HISTORICAL_PASS_CHART.qualified, coverage: 'stationary-passer-only' }) });
}
