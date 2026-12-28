import { cell, coords } from '../index.js';
import { validateSetup } from '../match/rules.js';
import { createTacticalContext } from './tactics.js';
export function snapshotLineup(team, lineup) {
    const ids = team.players.map(p => p.id);
    const copy = (f, offensive) => {
        const tactic = createTacticalContext(f);
        if (tactic.strategyId.startsWith('off_') !== offensive)
            throw Error('Mode tactique invalide');
        const all = [...f.starters.map(p => p.player_id), ...f.substitutes];
        if (all.length !== ids.length || new Set(all).size !== all.length || all.some(id => !ids.includes(id)))
            throw Error('Effectif tactique invalide');
        if (f.starters.length < 8 || f.starters.length > 11)
            throw Error('Nombre de titulaires invalide');
        validateSetup(0, f.starters.length, f.starters.map(p => p.cell));
        return Object.freeze({ ...tactic, starters: Object.freeze(f.starters.map(p => Object.freeze({ ...p }))), substitutes: Object.freeze([...f.substitutes]) });
    };
    return Object.freeze({ catalogVersion: lineup.catalogVersion, offensive: copy(lineup.offensive, true), defensive: copy(lineup.defensive, false) });
}
export function selectFormation(lineup, side, receiver) {
    return side === receiver ? lineup.offensive : lineup.defensive;
}
export function lineupSetup(team, formation, available, side, physical) {
    const id = (key) => side * 16 + team.players.findIndex(p => p.id === key);
    const target = Math.min(11, available.length), pool = formation.substitutes.map(id).filter(n => available.includes(n));
    const line = (c) => { const [x, y] = coords(c); return x === 12 && y >= 4 && y <= 10; };
    const slots = [...formation.starters].sort((a, b) => Number(line(b.cell)) - Number(line(a.cell)));
    const result = [];
    const used = new Set();
    for (const slot of slots) {
        const n = id(slot.player_id);
        if (available.includes(n)) {
            result.push({ id: n, cell: slot.cell });
            used.add(n);
        }
    }
    for (const slot of slots) {
        if (result.length >= target)
            break;
        if (result.some(p => p.cell === slot.cell))
            continue;
        const n = pool.shift();
        if (n === undefined)
            break;
        result.push({ id: n, cell: slot.cell });
        used.add(n);
    }
    const extra = [...pool, ...available.filter(n => !used.has(n) && !pool.includes(n))];
    const candidates = [cell(12, 7), cell(12, 6), cell(12, 8), ...Array.from({ length: 13 }, (_, i) => 12 - i).flatMap(x => [7, 6, 8, 5, 9, 4, 10].map(y => cell(x, y)))];
    while (result.length < target) {
        const n = extra.shift(), at = candidates.find(c => !result.some(p => p.cell === c));
        if (n === undefined || at === undefined)
            throw Error('Remplacement impossible');
        result.push({ id: n, cell: at });
    }
    // With casualties, retain the legal minimum on the line before other positions.
    const required = Math.min(3, target);
    while (result.filter(p => line(p.cell)).length < required) {
        const p = result.find(p => !line(p.cell)), at = candidates.find(c => line(c) && !result.some(q => q.cell === c));
        if (!p || at === undefined)
            throw Error('Ligne tactique impossible');
        result[result.indexOf(p)] = { ...p, cell: at };
    }
    const oriented = result.map(p => { const [x, y] = coords(p.cell); return { id: p.id, cell: physical === 0 ? p.cell : cell(25 - x, 14 - y) }; });
    validateSetup(physical, available.length, oriented.map(p => p.cell));
    return oriented;
}
