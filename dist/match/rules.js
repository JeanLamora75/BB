import { cell, coords } from '../index.js';
function int(n, min, max) { if (!Number.isInteger(n) || n < min || n > max)
    throw new RangeError('Valeur invalide'); }
export function validateSetup(side, available, cells) {
    int(side, 0, 1);
    int(available, 0, 16);
    if (cells.length !== Math.min(11, available) || new Set(cells).size !== cells.length)
        throw new Error('Effectif ou collision');
    let line = 0, top = 0, bottom = 0;
    for (const c of cells) {
        const [x, y] = coords(c);
        if ((x < 13) !== (side === 0))
            throw new Error('Demi-terrain adverse');
        if (x === (side === 0 ? 12 : 13) && y >= 4 && y <= 10)
            line++;
        if (y < 4)
            top++;
        if (y > 10)
            bottom++;
    }
    if (line < Math.min(3, cells.length) || top > 2 || bottom > 2)
        throw new Error('Ligne ou ailes');
}
const WEATHER = ['heat', 'sun', 'nice', 'nice', 'nice', 'nice', 'nice', 'nice', 'nice', 'rain', 'blizzard'];
export function weather(sum) { int(sum, 2, 12); return WEATHER[sum - 2]; }
const KICK = ['bribe', 'riot', 'perfect-defence', 'high-kick', 'cheering-fans', 'changing-weather', 'brilliant-coaching', 'quick-snap', 'blitz', 'throw-rock', 'pitch-invasion'];
export function kickoffEvent(sum) { int(sum, 2, 12); return KICK[sum - 2]; }
export function fame(own, other) { int(own, 2, 100); int(other, 2, 100); return own <= other ? 0 : own >= 2 * other ? 2 : 1; }
export function validateTurnsPerHalf(n) { int(n, 1, 20); return n; }
export function riotDelta(receivingTurns, roll, turnsPerHalf = 8) { validateTurnsPerHalf(turnsPerHalf); int(receivingTurns, 0, turnsPerHalf); if (receivingTurns === 0)
    return 1; if (receivingTurns >= turnsPerHalf - 1)
    return -1; if (roll === undefined)
    throw new Error('Jet requis'); int(roll, 1, 6); return roll <= 3 ? 1 : -1; }
export function agilitySuccess(ag, roll, modifier) { int(ag, 1, 10); int(roll, 1, 6); if (!Number.isInteger(modifier))
    throw new Error('Modificateur invalide'); return roll === 6 || (roll !== 1 && roll + modifier >= Math.max(1, 7 - ag)); }
export function movementCheck(ag, originZones, destZones, spent, ma, sprint, w) { int(ag, 1, 10); int(originZones, 0, 8); int(destZones, 0, 8); int(ma, 1, 10); int(spent, 0, ma + (sprint ? 3 : 2) - 1); if (!WEATHER.includes(w))
    throw new Error('Météo invalide'); return { dodge: originZones ? Math.max(2, Math.min(6, Math.max(1, 7 - ag) - 1 + destZones)) : null, gfi: spent >= ma ? (w === 'blizzard' ? 3 : 2) : null }; }
// side is the receiving team's current physical half, not its roster ID.
export function kickScatter(side, target, dx, dy, distance) { int(side, 0, 1); int(dx, -1, 1); int(dy, -1, 1); int(distance, 1, 6); if (!dx && !dy)
    throw new Error('Direction nulle'); const [x, y] = coords(target); if ((x < 13) !== (side === 0))
    throw new Error('Cible hors moitié'); const a = x + dx * distance, b = y + dy * distance; if (a < 0 || a >= 26 || b < 0 || b >= 15 || (a < 13) !== (side === 0))
    return null; return cell(a, b); }
// Normal turn clock only; special kickoff turns and riot application require separate resolution.
export class TurnClock {
    turnsPerHalf;
    #half = 1;
    #phase = 'setup';
    #turns = [0, 0];
    #score = [0, 0];
    #active = null;
    #receiver;
    #first;
    constructor(firstReceiver, turnsPerHalf = 8) {
        this.turnsPerHalf = turnsPerHalf;
        validateTurnsPerHalf(turnsPerHalf);
        int(firstReceiver, 0, 1);
        this.#first = firstReceiver;
        this.#receiver = firstReceiver;
    }
    get phase() { return this.#phase; }
    get half() { return this.#half; }
    get turns() { return [...this.#turns]; }
    get score() { return [...this.#score]; }
    get active() { return this.#active; }
    get receiver() { return this.#receiver; }
    static forProjection(half, active, turns, score, limit) {
        int(half, 1, 2);
        int(active, 0, 1);
        const clock = new TurnClock(active, limit);
        for (const n of turns)
            int(n, 0, limit);
        for (const n of score)
            if (!Number.isSafeInteger(n) || n < 0)
                throw new RangeError('Invalid projection score');
        if (turns[active] === 0)
            throw new Error('Active turn not started');
        clock.#half = half;
        clock.#turns = [...turns];
        clock.#score = [...score];
        clock.#active = active;
        clock.#phase = 'turn';
        return clock;
    }
    riot(roll) { if (this.#phase !== 'setup')
        throw new Error('Émeute hors engagement'); const delta = riotDelta(this.#turns[this.#receiver], roll, this.turnsPerHalf); this.#turns = [Math.max(0, Math.min(this.turnsPerHalf, this.#turns[0] + delta)), Math.max(0, Math.min(this.turnsPerHalf, this.#turns[1] + delta))]; if (this.#turns.every(t => t === this.turnsPerHalf))
        this.#phase = this.#half === 1 ? 'half-time' : 'finished'; }
    #start(side) { if (this.#turns[side] >= this.turnsPerHalf)
        throw new Error('Tours épuisés'); this.#turns[side]++; this.#active = side; this.#phase = 'turn'; }
    beginDrive(receiver) { if (this.#phase !== 'setup' || receiver !== this.#receiver)
        throw new Error('Engagement invalide'); const other = (1 - receiver); if (this.#turns[receiver] < this.turnsPerHalf)
        this.#start(receiver);
    else if (this.#turns[other] < this.turnsPerHalf)
        this.#start(other);
    else
        throw new Error('Mi-temps terminée'); }
    finish(touchdown) { if (this.#phase !== 'turn' || this.#active === null)
        throw new Error('Aucun tour'); if (touchdown !== undefined)
        int(touchdown, 0, 1); const next = (1 - this.#active); this.#active = null; if (touchdown !== undefined) {
        this.#score[touchdown]++;
        if (touchdown === next)
            this.#turns[touchdown] = Math.min(this.turnsPerHalf, this.#turns[touchdown] + 1);
    } if (this.#turns[0] === this.turnsPerHalf && this.#turns[1] === this.turnsPerHalf) {
        this.#phase = this.#half === 1 ? 'half-time' : 'finished';
        return;
    } if (touchdown !== undefined) {
        this.#receiver = (1 - touchdown);
        this.#phase = 'setup';
        return;
    } this.#start(this.#turns[next] < this.turnsPerHalf ? next : (1 - next)); }
    emptySetup(available) {
        if (this.#phase !== 'setup' || available.every(n => n > 0))
            throw new Error('Effectifs incompatibles');
        for (const n of available)
            int(n, 0, 16);
        this.#turns = [Math.min(this.turnsPerHalf, this.#turns[0] + 2), Math.min(this.turnsPerHalf, this.#turns[1] + 2)];
        if (available[0] > 0) {
            this.#score[0]++;
            this.#receiver = 1;
        }
        else if (available[1] > 0) {
            this.#score[1]++;
            this.#receiver = 0;
        }
        if (this.#turns.every(n => n === this.turnsPerHalf))
            this.#phase = this.#half === 1 ? 'half-time' : 'finished';
    }
    secondHalf() { if (this.#phase !== 'half-time')
        throw new Error('Mi-temps non atteinte'); this.#half = 2; this.#turns = [0, 0]; this.#receiver = (1 - this.#first); this.#phase = 'setup'; }
}
