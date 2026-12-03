import { coords, cell } from '../index.js';
import { agilitySuccess } from './rules.js';
const ranges = ['quick', 'short', 'long', 'bomb'];
const modifiers = { quick: 1, short: 0, long: -1, bomb: -2 };
// Limits represent calibrated ruler boundaries in square-width units.
// No default: numerical calibration requires the reference ruler.
export function passRange(from, to, limits) {
    const [x, y] = coords(from), [a, b] = coords(to);
    if (from === to)
        throw new Error('Cible identique au lanceur');
    if (limits.length !== 4 || limits.some((n, i) => !Number.isFinite(n) || n <= 0 || (i > 0 && n <= limits[i - 1])))
        throw new Error('Réglette invalide');
    const dx = Math.abs(a - x), dy = Math.abs(b - y), distance = Math.hypot(dx, dy);
    // Projection of the farthest corner onto the ruler's longitudinal axis.
    const extent = distance + (dx + dy) / (2 * distance);
    const i = limits.findIndex(n => extent < n);
    return i < 0 ? null : ranges[i];
}
export function passModifier(range, zones, w) {
    if (!ranges.includes(range) || !Number.isInteger(zones) || zones < 0 || zones > 8 || !['heat', 'sun', 'nice', 'rain', 'blizzard'].includes(w))
        throw new Error('Paramètres de passe invalides');
    if (w === 'blizzard' && (range === 'long' || range === 'bomb'))
        throw new Error('Portée interdite par le blizzard');
    return modifiers[range] - zones - (w === 'sun' ? 1 : 0);
}
export function passThreshold(ag, range, zones, w) {
    const mod = passModifier(range, zones, w);
    for (let die = 2; die <= 6; die++)
        if (agilitySuccess(ag, die, mod))
            return die;
    throw new Error('Seuil invalide');
}
const DIR = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
// Stop at first exit; throw-in resolution belongs to the ball engine.
export function scatterPass(target, rng) {
    let at = target;
    coords(at);
    const out = [];
    for (let i = 0; i < 3; i++) {
        const [x, y] = coords(at), direction = rng.uniform(8), [dx, dy] = DIR[direction];
        const a = x + dx, b = y + dy, to = a >= 0 && a < 26 && b >= 0 && b < 15 ? cell(a, b) : null;
        out.push({ from: at, direction, x: a, y: b, to });
        if (to === null)
            break;
        at = to;
    }
    return out;
}
export function classifyPass(ag, roll, range, zones, w) {
    const mod = passModifier(range, zones, w), accurate = agilitySuccess(ag, roll, mod);
    if (roll === 6)
        return 'accurate';
    if (roll === 1 || roll + mod <= 1)
        return 'fumble';
    return accurate ? 'accurate' : 'inaccurate';
}
export function interceptionThreshold(ag, zones, w) {
    if (!Number.isInteger(zones) || zones < 0 || zones > 8 || !['heat', 'sun', 'nice', 'rain', 'blizzard'].includes(w))
        throw new Error('Interception invalide');
    for (let die = 2; die <= 6; die++)
        if (agilitySuccess(ag, die, -2 - zones - (w === 'rain' ? 1 : 0)))
            return die;
    throw new Error('Seuil invalide');
}
// Separating axis test for overlap of a unit square and a finite rectangular ruler.
// Width is explicit and experimental until calibrated against the physical ruler.
export function interceptionCandidates(from, to, side, players, width) {
    const [x, y] = coords(from), [a, b] = coords(to), dx = a - x, dy = b - y, length = Math.hypot(dx, dy);
    if (!length || !Number.isFinite(width) || width <= 0 || (side !== 0 && side !== 1))
        throw new Error('Réglette invalide');
    const ux = dx / length, uy = dy / length, vx = -uy, vy = ux, h = width / 2;
    const mx = (x + a) / 2, my = (y + b) / 2;
    return players.filter(p => {
        if (p.side === side || !p.tackle || p.cell === null)
            return false;
        const [px, py] = coords(p.cell);
        if (Math.hypot(px - x, py - y) >= length || Math.hypot(px - a, py - b) >= length)
            return false;
        const sx = px - mx, sy = py - my;
        return Math.abs(sx) <= .5 + Math.abs(ux) * length / 2 + Math.abs(vx) * h
            && Math.abs(sy) <= .5 + Math.abs(uy) * length / 2 + Math.abs(vy) * h
            && Math.abs(sx * ux + sy * uy) <= length / 2 + (Math.abs(ux) + Math.abs(uy)) / 2
            && Math.abs(sx * vx + sy * vy) <= h + (Math.abs(vx) + Math.abs(vy)) / 2;
    }).map(p => p.id).sort((a, b) => a - b);
}
// One optional opposing attempt; a successful interception consumes no passing die.
export function resolvePassRoll(ag, range, zones, w, rng, interceptor) {
    passThreshold(ag, range, zones, w);
    let interceptionRoll = null;
    if (interceptor) {
        const required = interceptionThreshold(interceptor.ag, interceptor.zones, w);
        interceptionRoll = rng.die(6);
        if (interceptionRoll >= required)
            return { kind: 'intercepted', interceptionRoll };
    }
    const passRoll = rng.die(6);
    return { kind: classifyPass(ag, passRoll, range, zones, w), interceptionRoll, passRoll };
}
// Explicitly provisional laboratory geometry, not a certified physical ruler.
// LRB6 p12: four axial squares belong to short range. Other limits and width
// are hypotheses for controlled experiments only, never silently selected.
export const EXPERIMENTAL_RULER = Object.freeze({ id: 'bb-lab-ruler-v1', qualified: false, limits: Object.freeze([4.5, 7.5, 10.5, 13.5]), width: 1 });
// Discrete ranges transcribed from Manticore Design's historical passing chart.
// Secondary source: https://manticoredesign.wordpress.com/wp-content/uploads/2016/08/blood-bowl-reference-compendium-a4.pdf (p1, visual inspection).
// Each row stores the inclusive last x offset for quick, short, long, bomb;
// -1 means that band has no cells. Interception width is NOT calibrated.
const CHART_ENDS = Object.freeze([
    [3, 6, 10, 13], [3, 6, 10, 13], [2, 6, 10, 12], [1, 6, 9, 12], [-1, 5, 9, 12], [-1, 4, 8, 11], [-1, 3, 8, 11], [-1, -1, 7, 10], [-1, -1, 6, 10], [-1, -1, 4, 9], [-1, -1, 2, 8], [-1, -1, -1, 6], [-1, -1, -1, 4], [-1, -1, -1, 1]
]);
export const HISTORICAL_PASS_CHART = Object.freeze({ id: 'historical-chart-v1', qualified: false, interceptionWidth: 1 });
export function historicalPassRange(from, to) {
    const [x, y] = coords(from), [a, b] = coords(to), dx = Math.abs(a - x), dy = Math.abs(b - y);
    if (dx === 0 && dy === 0)
        throw new Error('Cible identique au lanceur');
    const row = CHART_ENDS[dy];
    if (!row)
        return null;
    const i = row.findIndex(end => dx <= end);
    return i < 0 ? null : ranges[i];
}
