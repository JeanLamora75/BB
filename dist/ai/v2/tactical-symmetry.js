import { WIDTH, HEIGHT, cell, coords } from '../../index.js';
export function mirrorCell(at, s) {
    const [x, y] = coords(at);
    return cell(s.longitudinal ? WIDTH - 1 - x : x, s.transverse ? HEIGHT - 1 - y : y);
}
const sideOf = (side, s) => s.swapSides ? (side === 0 ? 1 : 0) : side;
export function mirrorGeometryInput(view, s) {
    return { side: sideOf(view.side, s), attackX: s.longitudinal ? WIDTH - 1 - view.attackX : view.attackX, players: view.players.map(p => ({ ...p, side: sideOf(p.side, s), cell: p.cell === null ? null : mirrorCell(p.cell, s) })) };
}
export function mirrorGeometry(map, s) {
    const cells = map.cells.map(c => Object.freeze({ at: mirrorCell(c.at, s), occupant: c.occupant, zones: Object.freeze(s.swapSides ? [c.zones[1], c.zones[0]] : [c.zones[0], c.zones[1]]) })).sort((a, b) => a.at - b.at);
    const goals = map.attackX.map(x => s.longitudinal ? WIDTH - 1 - x : x);
    const attackX = Object.freeze(s.swapSides ? [goals[1], goals[0]] : [goals[0], goals[1]]);
    return Object.freeze({ cells: Object.freeze(cells), relations: map.relations, attackX });
}
// Geometry only: no path, RNG, policy, resource or regulatory equivalence implied.
export function canonicalGeometry(view) {
    let best;
    for (const longitudinal of [false, true])
        for (const transverse of [false, true])
            for (const swapSides of [false, true]) {
                const transform = Object.freeze({ longitudinal, transverse, swapSides });
                const mirrored = mirrorGeometryInput(view, transform);
                const input = { side: mirrored.side, attackX: mirrored.attackX, players: mirrored.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, status: p.status })).sort((a, b) => a.id - b.id) };
                const key = JSON.stringify(input);
                if (!best || key < best.key)
                    best = { key, input, transform };
            }
    return best;
}
