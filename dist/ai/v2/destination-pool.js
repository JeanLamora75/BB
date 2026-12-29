import { generateDestinations } from './destinations.js';
import { classifyCarrierDestinations } from './carrier-destinations.js';
import { classifyReceiverDestinations } from './receiver-destinations.js';
import { classifySupportDestinations } from './support-destinations.js';
import { classifyDefensiveDestinations } from './defensive-destinations.js';
const key = (c) => JSON.stringify([c.player, c.at, c.path.hasBall, c.path.spent, c.path.success, c.path.steps]);
const compare = (a, b) => b.path.success - a.path.success || a.path.spent - b.path.spent || a.at - b.at;
const bucket = (c) => [c.path.hasBall ? 'ball' : 'off-ball', c.roles.includes('touchdown') ? 'td' : c.roles.includes('recover-ball') ? 'recover' : Math.sign(c.progress), c.path.success >= .9 ? 'reliable' : 'ambitious'].join(':');
// Bound expensive classification by candidate count, not CPU time.
// Round robin across actors and geometric/risk families; no sporting score.
export function diversifyDestinations(input, limit, prioritizeBall = false, missions = []) {
    const missionTargets = new Map(missions.map(m => [m.player, new Set(m.targets)]));
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new Error('Invalid destination limit');
    const unique = new Map();
    for (const c of input)
        if (!unique.has(key(c)))
            unique.set(key(c), c);
    const actors = new Map();
    for (const c of unique.values()) {
        let groups = actors.get(c.player);
        if (!groups) {
            groups = new Map();
            actors.set(c.player, groups);
        }
        const k = bucket(c), group = groups.get(k) ?? [];
        group.push(c);
        groups.set(k, group);
    }
    const queues = [...actors.entries()].sort((a, b) => a[0] - b[0]).map(([id, groups]) => {
        const families = [...groups.entries()].sort((a, b) => Number(b[0].includes(':td:')) - Number(a[0].includes(':td:')) || Number(b[0].includes(':recover:')) - Number(a[0].includes(':recover:')) || a[0].localeCompare(b[0])).map(([, g]) => g.sort(compare));
        const queue = [];
        for (let i = 0; families.some(g => i < g.length); i++)
            for (const g of families) {
                const c = g[i];
                if (c)
                    queue.push(c);
            }
        return { id, queue };
    });
    const selected = [];
    // First preserve one scoring option per actor when capacity permits.
    const chosen = new Set();
    for (const { queue } of queues) {
        const c = queue.find(c => c.roles.includes('touchdown'));
        if (c && selected.length < limit) {
            selected.push(c);
            chosen.add(c);
        }
    }
    if (prioritizeBall) {
        const recovery = [...unique.values()].filter(c => c.roles.includes('recover-ball')).sort(compare)[0];
        if (recovery && !chosen.has(recovery) && selected.length < limit) {
            selected.push(recovery);
            chosen.add(recovery);
        }
        const advance = [...unique.values()].filter(c => c.path.hasBall && c.progress > 0 && c.path.success >= .9).sort((a, b) => b.progress - a.progress || compare(a, b))[0];
        if (advance && !chosen.has(advance) && selected.length < limit) {
            selected.push(advance);
            chosen.add(advance);
        }
    }
    // Give actors without a scoring reservation their first slot before repeats.
    for (const { queue } of queues) {
        if (selected.length >= limit)
            break;
        if (queue.some(c => chosen.has(c)))
            continue;
        const mission = queue.filter(c => !c.path.hasBall && c.path.success >= .9 && missionTargets.get(c.player)?.has(c.at)).sort(compare)[0];
        const reliableAlternative = missionTargets.has(queue[0]?.player ?? -1) ? queue.filter(c => !c.path.hasBall && c.path.success >= .9).sort(compare)[0] : undefined;
        const c = mission ?? reliableAlternative ?? queue[0];
        if (c) {
            selected.push(c);
            chosen.add(c);
        }
    }
    const remaining = queues.map(q => q.queue.filter(c => !chosen.has(c)));
    for (let i = 0; selected.length < limit && remaining.some(q => i < q.length); i++)
        for (const q of remaining) {
            const c = q[i];
            if (c && selected.length < limit)
                selected.push(c);
        }
    return Object.freeze({ selected: Object.freeze(selected), unique: unique.size, duplicates: input.length - unique.size, omitted: unique.size - selected.length, actorsAvailable: actors.size, actorsSelected: new Set(selected.map(c => c.player)).size });
}
export function buildDestinationPool(view, snapshot, limit = 128, ledger, prioritizeBall = false) {
    // Keep admission checks available even when scanning truncates.
    const admission = ledger?.child({ checks: Math.min(limit, ledger.remaining('candidates'), Math.ceil(ledger.remaining('checks') / 2)) });
    const raw = (() => { try {
        return generateDestinations(view, snapshot, ledger, prioritizeBall);
    }
    finally {
        admission?.close();
    } })();
    const selection = diversifyDestinations(raw.candidates, Math.min(limit, ledger?.remaining('candidates') ?? limit, ledger?.remaining('checks') ?? limit), prioritizeBall, snapshot.missions);
    if (ledger && !ledger.takeAll({ candidates: selection.selected.length, checks: selection.selected.length }))
        throw new Error('Destination admission failed');
    const set = { ...raw, candidates: selection.selected, truncated: raw.truncated || selection.omitted > 0 };
    const carrier = new Map(classifyCarrierDestinations(view, set, snapshot).map(c => [c.candidate, c]));
    const receiver = new Map(classifyReceiverDestinations(view, set, snapshot).map(c => [c.candidate, c]));
    const support = new Map(classifySupportDestinations(view, set).map(c => [c.candidate, c]));
    const defense = new Map(classifyDefensiveDestinations(view, set).map(c => [c.candidate, c]));
    const entries = set.candidates.map(candidate => Object.freeze({ candidate, carrier: carrier.get(candidate) ?? null, receiver: receiver.get(candidate) ?? null, support: support.get(candidate) ?? null, defense: defense.get(candidate) ?? null }));
    const roleCounts = {};
    for (const e of entries)
        for (const [family, roles] of [['base', e.candidate.roles], ['carrier', e.carrier?.roles ?? []], ['receiver', e.receiver?.roles ?? []], ['support', e.support?.roles ?? []], ['defense', e.defense?.roles ?? []]])
            for (const role of roles) {
                const k = family + ':' + role;
                roleCounts[k] = (roleCounts[k] ?? 0) + 1;
            }
    return Object.freeze({ entries: Object.freeze(entries), diagnostics: Object.freeze({ limit, generated: raw.candidates.length, unique: selection.unique, duplicates: selection.duplicates, omitted: selection.omitted, actorsAvailable: selection.actorsAvailable, actorsSelected: selection.actorsSelected, classified: entries.length, searchTruncated: raw.truncated, selectionTruncated: selection.omitted > 0, unknownCells: raw.unknownCells, roleCounts: Object.freeze(roleCounts) }) });
}
