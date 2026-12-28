import { eligible } from '../paths.js';
import { tacticalFit } from './player-fit.js';
import { macroContext } from './macro-actions.js';
export function rankAssignments(input, limit) {
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid assignment limit');
    const sorted = [...input].sort((a, b) => b.entry.candidate.path.success - a.entry.candidate.path.success || b.fit - a.fit || a.entry.candidate.path.spent - b.entry.candidate.path.spent || a.actor - b.actor || a.destination - b.destination || a.role.localeCompare(b.role));
    const selected = [], actors = new Set(), roles = new Set();
    const remaining = [...sorted];
    while (selected.length < limit && remaining.length) {
        let i = remaining.findIndex(a => !actors.has(a.actor) && !roles.has(a.role));
        if (i < 0)
            i = remaining.findIndex(a => !actors.has(a.actor));
        if (i < 0)
            i = remaining.findIndex(a => !roles.has(a.role));
        if (i < 0)
            i = 0;
        const a = remaining.splice(i, 1)[0];
        selected.push(a);
        actors.add(a.actor);
        roles.add(a.role);
    }
    return Object.freeze({ assignments: Object.freeze(selected), available: input.length, omitted: remaining.length, actorsSelected: actors.size, rolesSelected: roles.size });
}
// Candidates are alternatives, not simultaneous commitments or sporting values.
export function generateCollectiveAssignments(view, entries, limit = 128) {
    const out = [];
    if (macroContext(view) !== 'normal')
        return rankAssignments(out, limit);
    const holder = view.ball.kind === 'held' ? view.players.find(p => view.ball.kind === 'held' && p.id === view.ball.player) : undefined;
    for (const entry of entries) {
        const c = entry.candidate, p = view.players.find(q => q.id === c.player);
        if (!p || !eligible(view, p))
            continue;
        const fit = tacticalFit(p);
        const add = (role, score, evidence) => out.push(Object.freeze({ actor: p.id, role, destination: c.at, entry, fit: score, evidence: Object.freeze(evidence) }));
        if (c.path.hasBall) {
            if (view.ball.kind === 'loose')
                add('recovery', fit.recovery, ['conditional-pickup']);
            else if (holder?.id === p.id)
                add('carrier', fit.mobility, [...c.roles]);
            continue;
        }
        const s = entry.support, r = entry.receiver, d = entry.defense;
        if (holder?.side === view.side) {
            if (s?.blockChanges.some(b => b.after > b.before))
                add('block-support', fit.blocking, ['improved-block-dice']);
            if (s && s.clearedForwardCell !== null)
                add('opener', fit.mobility, ['geometric-clearance']);
            if (s && s.protectionGain > 0)
                add('protector', fit.mobility, ['fewer-exposed-approaches']);
            if (r && r.depthAhead > 0 && r.receiverZones === 0 && ((r.passUnused && r.passRange !== null) || (r.handoffUnused && r.roles.includes('handoff-position'))))
                add('receiver', fit.receiving, ['forward-unmarked-transfer-option']);
        }
        if (d) {
            if (d.carrierPressureGain > 0)
                add('pressure', fit.blocking, ['increased-pressure']);
            if (d.coveredLanes.length > d.lostLanes.length)
                add('screen', fit.mobility, ['net-lane-coverage']);
            if (d.markedReceivers.length > d.lostReceivers.length || d.coveredPasses.length > d.lostPasses.length)
                add('coverage', fit.mobility, ['net-receiver-or-pass-coverage']);
            if (d.roles.includes('recovery-ready'))
                add('recovery', fit.recovery, ['near-ball-not-pickup']);
        }
    }
    return rankAssignments(out, limit);
}
