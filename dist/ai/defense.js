import { coords, cell, neighbors, SKILLS } from '../index.js';
import { movementCheck } from '../match/rules.js';
import { tacticalCoefficient } from './tactics.js';
export const DEFENSE_VERSION = 'defense-v14';
const distance = (a, b) => { const [x, y] = coords(a), [u, w] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - w)); };
// Marginal collective control, evaluated only on the current observable board.
export function defensiveGain(v, unit, carrier, to) {
    if (unit.cell === null || carrier.cell === null || carrier.side === v.side)
        return { pressure: 0, coverage: 0, approach: 0 };
    const from = unit.cell, standing = unit.status === 'standing', focus = carrier.cell;
    const others = v.players.filter(p => p.id !== unit.id && p.side === v.side && p.status === 'standing' && p.cell !== null);
    const marked = others.filter(p => distance(p.cell, focus) === 1).length;
    const pressureValue = (at) => distance(at, focus) === 1 ? (v.match?.tactic?.strategyId.startsWith('def_') ? Math.max(0, 16 - 8 * marked) : Math.max(1, 16 - 5 * marked)) : 0;
    const [cx, cy] = coords(focus), dir = v.attackX === 25 ? -1 : 1;
    // Potential forward lanes toward our own end zone: bounded three-column window.
    const tactic = v.match?.tactic;
    const defensive = tactic?.strategyId.startsWith('def_') ? tactic : undefined;
    const width = defensive ? Math.round(4 * tacticalCoefficient(defensive, 'width')) - 2 : 2;
    const mobility = carrier.player?.profile.ma ?? 6;
    const depthLimit = defensive ? Math.max(1, Math.min(mobility, Math.round(mobility * .5 * tacticalCoefficient(defensive, 'depth')))) : 3;
    const lanes = new Map();
    const occupied = defensive ? new Set(v.players.filter(p => p.id !== unit.id && p.id !== carrier.id && p.cell !== null).map(p => p.cell)) : undefined;
    const profile = carrier.player?.profile;
    const zoneCounts = new Map();
    if (defensive)
        for (const p of others)
            for (const at of neighbors(p.cell))
                zoneCounts.set(at, (zoneCounts.get(at) ?? 0) + 1);
    let probabilities = new Map([[focus, 1]]);
    let previous = new Set([focus]);
    for (let depth = 1; depth <= depthLimit; depth++) {
        const next = new Set();
        const nextProbabilities = new Map();
        for (let dy = -width; dy <= width; dy++) {
            const x = cx + dir * depth, y = cy + dy;
            if (x < 0 || x >= 26 || y < 0 || y >= 15)
                continue;
            const at = cell(x, y);
            if (occupied && (occupied.has(at) || ![-1, 0, 1].some(offset => y + offset >= 0 && y + offset < 15 && previous.has(cell(x - dir, y + offset)))))
                continue;
            let chance = 1;
            if (defensive && profile) {
                chance = 0;
                for (const offset of [-1, 0, 1]) {
                    if (y + offset < 0 || y + offset >= 15)
                        continue;
                    const origin = cell(x - dir, y + offset), prior = probabilities.get(origin);
                    if (prior === undefined)
                        continue;
                    const check = movementCheck(profile.ag, zoneCounts.get(origin) ?? 0, zoneCounts.get(at) ?? 0, depth - 1, profile.ma, profile.skills.includes(SKILLS.Sprint), v.weather);
                    const dodge = check.dodge === null ? 1 : (7 - check.dodge) / 6;
                    const gfi = check.gfi === null ? 1 : (7 - check.gfi) / 6;
                    chance = Math.max(chance, prior * dodge * gfi);
                }
            }
            lanes.set(at, (depth === 1 ? 3 : 2) * chance);
            next.add(at);
            nextProbabilities.set(at, chance);
        }
        previous = next;
        probabilities = nextProbabilities;
    }
    const covered = new Set(others.flatMap(p => [p.cell, ...neighbors(p.cell)]));
    const cover = (at) => [at, ...neighbors(at)].reduce((sum, c) => {
        const value = lanes.get(c) ?? 0;
        if (!covered.has(c))
            return sum + value;
        if (defensive && c !== at && zoneCounts.get(c) === 1)
            return sum + value * .25;
        return sum;
    }, 0);
    const intercept = (at) => defensive ? (lanes.get(at) ?? 0) * tacticalCoefficient(defensive, 'pressure') : 0;
    const approachValue = (at) => {
        const base = Math.max(0, 8 - distance(at, focus)) * Math.max(.5, 2 - marked * .5);
        if (!defensive)
            return base;
        const [x, y] = coords(at), ahead = (x - cx) * dir;
        const usefulAngle = ahead > 0 ? 1 : ahead === 0 && y !== cy ? .85 : .5;
        return base * usefulAngle;
    };
    // Retain a last line between the carrier and our end zone, rather than chase from behind.
    const goalDepth = Math.round(6 * tacticalCoefficient(defensive, 'depth'));
    const goalWidth = Math.max(1, width + 1);
    const isGoalSide = (at) => { const [x, y] = coords(at); const depth = (x - cx) * dir; return depth >= 1 && depth <= goalDepth && Math.abs(y - cy) <= goalWidth; };
    const existingCover = defensive ? others.filter(p => isGoalSide(p.cell)).length : 0;
    const goalSide = (at) => isGoalSide(at) ? 3 * tacticalCoefficient(defensive, 'protection') / (1 + existingCover) : 0;
    const markingTargets = defensive ? v.players.filter(p => p.side !== v.side && p.id !== carrier.id && p.status === 'standing' && p.cell !== null && !others.some(q => distance(q.cell, p.cell) === 1)).map(p => {
        const proximity = distance(p.cell, focus);
        return { cell: p.cell, weight: proximity === 1 ? 3 : proximity <= 3 ? 2 : 1 };
    }) : [];
    const markingValue = (at) => defensive ? markingTargets.reduce((sum, p) => sum + (distance(at, p.cell) === 1 ? p.weight : 0), 0) * 2 * (tacticalCoefficient(defensive, 'marking') - 1) : 0;
    const immediateSupport = markingTargets.filter(p => p.weight === 3);
    const recoveryPosition = (at) => {
        if (!defensive || !marked || distance(at, focus) !== 2)
            return 0;
        const [x] = coords(at);
        if ((x - cx) * dir > 0)
            return 0;
        const threats = v.players.filter(p => p.side !== v.side && p.status === 'standing' && p.cell !== null && distance(p.cell, at) === 1).length;
        const ready = others.filter(p => distance(p.cell, focus) === 2 && (coords(p.cell)[0] - cx) * dir <= 0).length;
        return Math.max(0, 4 - 2 * threats - 2 * ready) * tacticalCoefficient(defensive, 'cohesion');
    };
    const isolationValue = (at) => defensive && distance(at, focus) === 1
        ? Math.min(6, immediateSupport.reduce((sum, p) => sum + (distance(at, p.cell) === 1 ? 3 : 0), 0)) * tacticalCoefficient(defensive, 'cohesion') : 0;
    return { pressure: (pressureValue(to) - (standing ? pressureValue(from) : 0)) * tacticalCoefficient(defensive, 'pressure'), coverage: (cover(to) + goalSide(to) + intercept(to) - (standing ? cover(from) + goalSide(from) + intercept(from) : 0)) * tacticalCoefficient(defensive, 'cohesion') + markingValue(to) + isolationValue(to) + recoveryPosition(to) - (standing ? markingValue(from) + isolationValue(from) + recoveryPosition(from) : 0), approach: (approachValue(to) - (standing ? approachValue(from) : 0)) * tacticalCoefficient(defensive, 'tempo') };
}
