import { coords, cell, neighbors } from '../index.js';
export const DEFENSE_VERSION = 'defense-v2';
const distance = (a, b) => { const [x, y] = coords(a), [u, w] = coords(b); return Math.max(Math.abs(x - u), Math.abs(y - w)); };
// Marginal collective control, evaluated only on the current observable board.
export function defensiveGain(v, unit, carrier, to) {
    if (unit.cell === null || carrier.cell === null || carrier.side === v.side)
        return { pressure: 0, coverage: 0, approach: 0 };
    const from = unit.cell, standing = unit.status === 'standing', focus = carrier.cell;
    const others = v.players.filter(p => p.id !== unit.id && p.side === v.side && p.status === 'standing' && p.cell !== null);
    const marked = others.filter(p => distance(p.cell, focus) === 1).length;
    const pressureValue = (at) => distance(at, focus) === 1 ? Math.max(1, 16 - 5 * marked) : 0;
    const [cx, cy] = coords(focus), dir = v.attackX === 25 ? -1 : 1;
    // Potential forward lanes toward our own end zone: bounded three-column window.
    const lanes = new Map();
    for (let depth = 1; depth <= 3; depth++)
        for (let dy = -2; dy <= 2; dy++) {
            const x = cx + dir * depth, y = cy + dy;
            if (x >= 0 && x < 26 && y >= 0 && y < 15)
                lanes.set(cell(x, y), depth === 1 ? 3 : 2);
        }
    const covered = new Set(others.flatMap(p => [p.cell, ...neighbors(p.cell)]));
    const cover = (at) => [at, ...neighbors(at)].reduce((sum, c) => sum + (covered.has(c) ? 0 : lanes.get(c) ?? 0), 0);
    const approachValue = (at) => Math.max(0, 8 - distance(at, focus)) * Math.max(.5, 2 - marked * .5);
    // Retain a last line between the carrier and our end zone, rather than chase from behind.
    const goalSide = (at) => { const [x, y] = coords(at); const depth = (x - cx) * dir; return depth >= 1 && depth <= 6 && Math.abs(y - cy) <= 3 ? 3 : 0; };
    return { pressure: pressureValue(to) - (standing ? pressureValue(from) : 0), coverage: cover(to) + goalSide(to) - (standing ? cover(from) + goalSide(from) : 0), approach: approachValue(to) - (standing ? approachValue(from) : 0) };
}
