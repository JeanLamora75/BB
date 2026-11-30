import { cell, coords } from '../index.js';
import { agilitySuccess } from './rules.js';
const DIR = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const inside = (x, y) => x >= 0 && x < 26 && y >= 0 && y < 15;
export function catchThreshold(ag, zones, w, accurate = false) {
    if (!Number.isInteger(zones) || zones < 0 || zones > 8)
        throw new RangeError('Zones invalides');
    let required = 2;
    while (required < 6 && !agilitySuccess(ag, required, (accurate ? 1 : 0) - zones - (w === 'rain' ? 1 : 0)))
        required++;
    return required;
}
// Resolve trajectory only; the caller handles occupancy and subsequent bounces.
export function ballFlight(origin, rng, exit, observe) {
    let [x, y] = coords(origin);
    const events = [];
    const direction = exit ? null : rng.uniform(8), [dx, dy] = exit ?? DIR[direction];
    if (exit) {
        if (inside(x + dx, y + dy) || !Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) > 1 || Math.abs(dy) > 1)
            throw new Error('Sortie invalide');
        events.push({ type: 'crowd-ball', data: { from: origin, dx, dy } });
    }
    else
        events.push({ type: 'bounce-roll', data: { from: origin, direction: direction } });
    let vx = dx, vy = dy, distance = 1;
    for (let count = 0; count < 1024; count++) {
        let exited = false;
        for (let i = 0; i < distance; i++) {
            const nx = x + vx, ny = y + vy;
            if (inside(nx, ny)) {
                x = nx;
                y = ny;
                observe?.(x, y);
                continue;
            }
            observe?.(nx, ny);
            const horizontal = nx < 0 || nx >= 26, vertical = ny < 0 || ny >= 15;
            const last = cell(x, y);
            const d = rng.die(6), a = rng.die(6), b = rng.die(6), offset = d <= 2 ? -1 : d <= 4 ? 0 : 1;
            if (horizontal && vertical) {
                // Spike convention: three inward rays at a double-boundary exit.
                const ix = nx < 0 ? 1 : -1, iy = ny < 0 ? 1 : -1;
                vx = d <= 4 ? ix : 0;
                vy = d >= 3 ? iy : 0;
                events.push({ type: 'corner-convention', data: { cell: last, direction: d } });
            }
            else if (horizontal) {
                vx = nx < 0 ? 1 : -1;
                vy = offset;
            }
            else {
                vy = ny < 0 ? 1 : -1;
                vx = offset;
            }
            distance = a + b;
            events.push({ type: 'throw-in', data: { from: last, direction: d, d1: a, d2: b, dx: vx, dy: vy, distance } });
            exited = true;
            break;
        }
        if (!exited) {
            const dest = cell(x, y);
            events.push({ type: events.some(e => e.type === 'throw-in') ? 'throw-in-land' : 'bounce', data: { from: origin, to: dest } });
            return { kind: 'rest', cell: dest, events };
        }
    }
    throw new Error('Renvoi du public non terminé');
}
export function koReturns(roll) { if (!Number.isInteger(roll) || roll < 1 || roll > 6)
    throw new RangeError('D6 invalide'); return roll >= 4; }
