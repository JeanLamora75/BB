export const WIDTH = 26, HEIGHT = 15, CELLS = 390;
function integer(n, min, max) { if (!Number.isInteger(n) || n < min || n > max)
    throw new RangeError('Valeur hors limites'); }
export function cell(x, y) { integer(x, 0, 25); integer(y, 0, 14); return y * WIDTH + x; }
export function coords(i) { integer(i, 0, 389); return [i % WIDTH, Math.floor(i / WIDTH)]; }
const adjacent = Array.from({ length: CELLS }, (_, i) => { const [x, y] = coords(i); const a = []; for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
        if ((dx || dy) && x + dx >= 0 && x + dx < WIDTH && y + dy >= 0 && y + dy < HEIGHT)
            a.push(cell(x + dx, y + dy)); return Object.freeze(a); });
export function neighbors(i) { integer(i, 0, 389); return adjacent[i]; }
export class Board {
    #occupancy = new Int16Array(CELLS).fill(-1);
    #zones = [new Uint8Array(CELLS), new Uint8Array(CELLS)];
    #pieces = new Map();
    occupant(i) { integer(i, 0, 389); return this.#occupancy[i]; }
    zone(side, i) { integer(side, 0, 1); integer(i, 0, 389); return this.#zones[side][i]; }
    #influence(p, d) { if (p.tackle)
        for (const n of neighbors(p.cell)) {
            const z = this.#zones[p.side];
            z[n] = z[n] + d;
        } }
    set(id, side, i, tackle) { integer(id, 0, 31); integer(side, 0, 1); integer(i, 0, 389); const occupant = this.occupant(i); if (occupant !== -1 && occupant !== id)
        throw new Error('Case occupée'); const old = this.#pieces.get(id); if (old && old.side !== side)
        throw new Error('Équipe immuable'); this.remove(id); const p = { side, cell: i, tackle }; this.#pieces.set(id, p); this.#occupancy[i] = id; this.#influence(p, 1); }
    remove(id) { integer(id, 0, 31); const old = this.#pieces.get(id); if (!old)
        return; this.#influence(old, -1); this.#occupancy[old.cell] = -1; this.#pieces.delete(id); }
    assertConsistent() { const occ = new Int16Array(CELLS).fill(-1); const z = [new Uint8Array(CELLS), new Uint8Array(CELLS)]; for (const [id, p] of this.#pieces) {
        if (occ[p.cell] !== -1)
            throw new Error('Collision');
        occ[p.cell] = id;
        if (p.tackle)
            for (const n of neighbors(p.cell))
                z[p.side][n] = z[p.side][n] + 1;
    } for (let i = 0; i < CELLS; i++)
        if (occ[i] !== this.#occupancy[i] || z[0][i] !== this.#zones[0][i] || z[1][i] !== this.#zones[1][i])
            throw new Error('Terrain incohérent'); }
}
export const SKILLS = Object.freeze({ Block: 0, Dodge: 1, SureHands: 2, Pass: 3, Catch: 4, Sprint: 5, Leap: 6 });
export function skillMask(ids) { const m = new Uint32Array(2); for (const id of ids) {
    integer(id, 0, 63);
    m[id >>> 5] = (m[id >>> 5] | (1 << (id & 31))) >>> 0;
} return m; }
export function hasSkill(m, id) { integer(id, 0, 63); return ((m[id >>> 5] ?? 0) & (1 << (id & 31))) !== 0; }
function profile(role, ma, st, ag, av, cost, skills = []) { return Object.freeze({ role, ma, st, ag, av, cost, skills: Object.freeze(skills) }); }
function team(id, name, rerollCost, groups) { const players = []; for (const [count, p] of groups)
    for (let i = 0; i < count; i++)
        players.push(Object.freeze({ id: id + String(players.length + 1).padStart(2, '0'), profile: p })); return Object.freeze({ id, name, rerollCost, players: Object.freeze(players) }); }
const S = SKILLS;
export const TEAMS = Object.freeze([
    team('H', "Lions d'Acier", 50000, [[6, profile('lineman', 6, 3, 3, 8, 50000)], [2, profile('thrower', 6, 3, 3, 8, 70000, [S.SureHands, S.Pass])], [2, profile('catcher', 8, 2, 3, 7, 70000, [S.Catch, S.Dodge])], [2, profile('blitzer', 7, 3, 3, 8, 90000, [S.Block])]]),
    team('O', 'Crânes Rouges', 60000, [[6, profile('lineman', 5, 3, 3, 9, 50000)], [2, profile('thrower', 5, 3, 3, 8, 70000, [S.SureHands, S.Pass])], [2, profile('black-orc', 4, 4, 2, 9, 80000)], [2, profile('blitzer', 6, 3, 3, 9, 80000, [S.Block])]]),
    team('E', "Flèches d'Émeraude", 50000, [[6, profile('lineman', 7, 3, 4, 7, 70000)], [1, profile('thrower', 7, 3, 4, 7, 90000, [S.Pass])], [2, profile('catcher', 8, 2, 4, 7, 90000, [S.Catch, S.Dodge, S.Sprint])], [2, profile('wardancer', 8, 3, 4, 7, 120000, [S.Block, S.Dodge, S.Leap])]])
]);
export function instantiate(t, side) { integer(side, 0, 1); return Object.freeze(t.players.map(p => Object.freeze({ id: `${side}:${p.id}`, profile: p.profile }))); }
export const RNG_VERSION = 'xoshiro128ss-v1';
function rotl(x, k) { return ((x << k) | (x >>> (32 - k))) >>> 0; }
export class Rng {
    #s;
    constructor(state) { if (state.length !== 4)
        throw new RangeError('État RNG'); for (const n of state)
        integer(n, 0, 0xffffffff); if (state.every(n => n === 0))
        throw new RangeError('État nul'); this.#s = Uint32Array.from(state); }
    static fromSeed(seed, stream) { integer(seed, 0, 0xffffffff); integer(stream, 0, 0xffffffff); let x = (seed ^ Math.imul(stream, 0x9e3779b9)) >>> 0; const words = Array.from({ length: 4 }, () => { x = (x + 0x9e3779b9) >>> 0; let z = x; z = Math.imul(z ^ (z >>> 16), 0x21f0aaad); z = Math.imul(z ^ (z >>> 15), 0x735a2d97); return (z ^ (z >>> 15)) >>> 0; }); if (!words.some(n => n !== 0))
        words[0] = 1; return new Rng(words); }
    state() { return Array.from(this.#s); }
    next() { let [a, b, c, d] = this.#s; const result = Math.imul(rotl(Math.imul(b, 5), 7), 9) >>> 0; const t = b << 9; c ^= a; d ^= b; b ^= c; a ^= d; c ^= t; d = rotl(d, 11); this.#s[0] = a; this.#s[1] = b; this.#s[2] = c; this.#s[3] = d; return result; }
    uniform(n) { integer(n, 1, 0x100000000); const limit = 0x100000000 - 0x100000000 % n; let r; do {
        r = this.next();
    } while (r >= limit); return r % n; }
    die(n) { return this.uniform(n) + 1; }
    block() { return [0, 1, 2, 2, 3, 4][this.uniform(6)]; }
}
export class Journal {
    #events = [];
    append(type, data) { if (!type)
        throw new Error('Type vide'); for (const v of Object.values(data))
        if (v !== null && !['string', 'number', 'boolean'].includes(typeof v) || typeof v === 'number' && !Number.isFinite(v))
            throw new Error('Donnée non sérialisable'); const e = Object.freeze({ seq: this.#events.length, version: 1, type, data: Object.freeze({ ...data }) }); this.#events.push(e); return e; }
    snapshot() { return Object.freeze([...this.#events]); }
}
