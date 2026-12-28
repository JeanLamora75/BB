import { Rng, Journal, instantiate, coords, cell } from '../index.js';
import { Drive } from './drive.js';
import { TurnClock, weather, fame, validateSetup } from './rules.js';
import { recoveryAtRestart, resolveKickEffect } from './kickoff.js';
import { perfectDefence, quickSnap, highKick } from './kickoff-spatial.js';
const DIR = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const other = (s) => s === 0 ? 1 : 0;
// Normal-turn integration harness. Kickoff landing and events must still be
// resolved by the rules engine before this is a full-match simulation.
export class MatchSession {
    #clock;
    #rng;
    #teams;
    #weather;
    #fame;
    #log = new Journal();
    #drive = null;
    #unavailable = [];
    #rerolls = [3, 3];
    #prepared = false;
    #rerollHalfEnded = 0;
    #recordRerollHalfEnd() { if (this.#rerollHalfEnded === this.half)
        return; this.#log.append('reroll-half-end', { half: this.half, stock0: this.#rerolls[0], stock1: this.#rerolls[1] }); this.#rerollHalfEnded = this.half; }
    #observer;
    observeDrive(observer) { this.#observer = observer; }
    #observeDrive(operation, state, count) { this.#observer?.(operation, state, this.#log.snapshot().length + count); }
    #sessionObserver;
    observeSession(observer) { this.#sessionObserver = observer; }
    #traceSession(operation) { this.#sessionObserver?.(operation); }
    get unavailable() { return this.#unavailable.map(p => ({ ...p })); }
    #kick = null;
    #bribes = [0, 0];
    constructor(teams, seed, firstReceiver, turnsPerHalf = 8) {
        this.#teams = teams;
        this.#rng = Rng.fromSeed(seed, 0);
        this.#clock = new TurnClock(firstReceiver, turnsPerHalf);
        const dice = [this.#rng.die(6), this.#rng.die(6), this.#rng.die(6), this.#rng.die(6)];
        const crowd = [dice[0] + dice[1], dice[2] + dice[3]];
        this.#log.append('crowd-roll', { side: 0, die1: dice[0], die2: dice[1] });
        this.#log.append('crowd-roll', { side: 1, die1: dice[2], die2: dice[3] });
        this.#fame = [fame(crowd[0], crowd[1]), fame(crowd[1], crowd[0])];
        const w1 = this.#rng.die(6), w2 = this.#rng.die(6);
        this.#weather = weather(w1 + w2);
        this.#log.append('weather-roll', { die1: w1, die2: w2 });
        this.#log.append('match-start', { crowd0: crowd[0], crowd1: crowd[1], weather: this.#weather });
        this.#log.append('reroll-half-start', { half: 1, stock0: this.#rerolls[0], stock1: this.#rerolls[1] });
    }
    get clockPhase() { return this.#clock.phase; }
    get phase() { return this.#kick ? 'kick-event' : this.#drive?.bonusActive ? 'bonus' : this.#drive?.landingActive ? 'landing' : this.#clock.phase; }
    get half() { return this.#clock.half; }
    get score() { return this.#clock.score; }
    get turns() { return this.#clock.turns; }
    get receiver() { return this.#clock.receiver; }
    get weather() { return this.#drive ? this.#drive.weather : this.#weather; }
    get fame() { return [...this.#fame]; }
    get bribes() { return this.#drive ? this.#drive.bribes : [...this.#bribes]; }
    get drive() { return this.#drive; }
    get rerolls() { return this.#drive ? this.#drive.rerolls : [...this.#rerolls]; }
    events() { const prior = this.#log.snapshot(); return Object.freeze([...prior, ...(this.#drive?.events() ?? []).map((e, i) => Object.freeze({ ...e, seq: prior.length + i }))]); }
    #collect() {
        if (!this.#drive)
            return;
        const cp = this.#drive.checkpoint();
        this.#rng = new Rng(cp.rngState);
        this.#rerolls = cp.rerolls;
        this.#bribes = cp.bribes;
        this.#weather = cp.weather;
        for (const e of this.#drive.events())
            this.#log.append(e.type, { ...e.data });
        this.#unavailable = cp.players.filter(p => p.status === 'ko' || p.status === 'injured' || p.status === 'ejected').map(p => ({ id: p.id, status: p.status }));
        this.#drive = null;
        this.#traceSession('drive-collected');
        if (this.#clock.phase !== 'finished') {
            const result = recoveryAtRestart(this.#unavailable.filter(p => p.status === 'ko').map(p => p.id), cp.players.filter(p => p.cell !== null).map(p => p.id), this.#weather, this.#rng);
            for (const h of result.heat) {
                this.#log.append('heat-roll', { player: h.id, roll: h.roll });
                if (result.unavailable.includes(h.id))
                    this.#unavailable.push({ id: h.id, status: 'heat' });
                this.#traceSession('heat-resolved');
            }
            const returned = new Set(result.returned);
            for (const k of result.recovery) {
                this.#log.append('ko-roll', { player: k.id, roll: k.roll });
                if (returned.has(k.id))
                    this.#unavailable = this.#unavailable.filter(p => p.id !== k.id || p.status !== 'ko');
                this.#traceSession('ko-resolved');
            }
        }
        this.#drive = null;
    }
    prepare() {
        if (this.#drive && !this.#drive.closed)
            throw new Error('Drive actif');
        if (this.#prepared)
            throw new Error('Placement déjà préparé');
        this.#collect();
        if (this.#clock.phase === 'half-time') {
            this.#recordRerollHalfEnd();
            this.#clock.secondHalf();
            this.#rerolls = [3, 3];
            this.#log.append('half-start', { half: 2 });
            this.#log.append('reroll-half-start', { half: 2, stock0: this.#rerolls[0], stock1: this.#rerolls[1] });
            this.#traceSession('half-clock-committed');
        }
        if (this.#clock.phase !== 'setup')
            throw new Error('Match terminé');
        this.#prepared = true;
        return this.available();
    }
    available() {
        return [0, 1].map(s => instantiate(this.#teams[s], s).map((_, i) => s * 16 + i).filter(id => !this.#unavailable.some(p => p.id === id)));
    }
    emptyRestart() {
        if (!this.#prepared || this.#kick)
            throw new Error('Placement non préparé');
        const a = this.available();
        this.#clock.emptySetup([a[0].length, a[1].length]);
        this.#log.append('empty-setup', { available0: a[0].length, available1: a[1].length });
        this.#unavailable = this.#unavailable.filter(p => p.status !== 'heat');
        this.#unavailable = this.#unavailable.filter(p => {
            if (p.status !== 'ko' || this.#clock.phase === 'finished')
                return true;
            const roll = this.#rng.die(6);
            this.#log.append('ko-roll', { player: p.id, roll });
            return roll < 4;
        });
        this.#prepared = false;
    }
    startNormalFixture(setup, ballCell, kickoff) {
        if (!this.#prepared || this.#kick || this.#clock.phase !== 'setup')
            throw new Error('Placement non préparé');
        const a = this.available();
        if (!a[0].length || !a[1].length)
            throw new Error('Utiliser emptyRestart');
        for (const side of [0, 1]) {
            validateSetup(this.#clock.half === 2 ? other(side) : side, a[side].length, setup[side].map(p => p.cell));
            if (setup[side].some(p => !a[side].includes(p.id)))
                throw new Error('Joueur indisponible');
        }
        const receiver = this.#clock.receiver;
        const bonus = kickoff?.kind === 'blitz';
        const first = bonus ? other(receiver) : this.#clock.turns[receiver] < this.#clock.turnsPerHalf ? receiver : other(receiver);
        const d = new Drive({ observe: (operation, state, count) => this.#observeDrive(operation, state, count), teams: this.#teams, first, seed: 0, rngState: this.#rng.state(), weather: this.#weather, reversed: this.#clock.half === 2, setup, ballCell, unavailable: this.#unavailable, rerolls: this.#rerolls, bribes: this.#bribes, ...(bonus ? { bonusReceiver: receiver, onBonusEnd: () => { this.#clock.beginDrive(receiver); return this.#clock.active; } } : kickoff ? { kickoff } : {}), onTurnEnd: scorer => { this.#clock.finish(scorer ?? undefined); return this.#clock.active; } });
        if (!bonus)
            this.#clock.beginDrive(receiver);
        this.#drive = d;
        this.#prepared = false;
        this.#traceSession('fixture-clock-committed');
        return d;
    }
    get kickoffPending() { return this.#kick ? { sum: this.#kick.sum, target: this.#kick.target, landing: this.#kick.landing, effect: JSON.parse(JSON.stringify(this.#kick.effect)) } : null; }
    drawKickoff(setup, target) {
        if (!this.#prepared || this.#kick || this.#clock.phase !== 'setup')
            throw new Error('Engagement non préparé');
        const available = this.available(), receiver = this.receiver, physical = this.half === 2 ? other(receiver) : receiver;
        for (const side of [0, 1]) {
            validateSetup(this.half === 2 ? other(side) : side, available[side].length, setup[side].map(p => p.cell));
            if (!setup[side].length || new Set(setup[side].map(p => p.id)).size !== setup[side].length || setup[side].some(p => !available[side].includes(p.id)))
                throw new Error('Effectif illégal');
        }
        const [x, y] = coords(target);
        if ((x < 13) !== (physical === 0))
            throw new Error('Cible hors moitié');
        const rng = new Rng(this.#rng.state()), direction = rng.uniform(8), distance = rng.die(6), [dx, dy] = DIR[direction];
        let a = x + dx * distance, b = y + dy * distance;
        const die1 = rng.die(6), die2 = rng.die(6), sum = die1 + die2;
        const draws = [];
        const recorded = { die: (n) => { const value = rng.die(n); draws.push({ kind: 'die', bound: n, value }); return value; }, uniform: (n) => { const value = rng.uniform(n); draws.push({ kind: 'uniform', bound: n, value }); return value; } };
        const effect = resolveKickEffect(sum, { fame: this.#fame, onPitch: [setup[0].map(p => p.id), setup[1].map(p => p.id)], assistants: [0, 0], cheerleaders: [0, 0], receivingTurns: this.turns[receiver], turnsPerHalf: this.#clock.turnsPerHalf }, recorded);
        if (effect.kind === 'weather' && effect.gust) {
            const [gx, gy] = DIR[recorded.uniform(8)];
            a += gx;
            b += gy;
        }
        const landing = a >= 0 && a < 26 && b >= 0 && b < 15 && (a < 13) === (physical === 0) ? cell(a, b) : null;
        this.#kick = { setup: setup.map(side => side.map(p => ({ ...p }))), target, landing, effect, sum, rngState: rng.state() };
        this.#log.append('kickoff-draw', { target, direction, distance, die1, die2, sum, landing });
        for (const draw of draws)
            this.#log.append('kickoff-random', { event: sum, ...draw });
    }
    resolveKickoff(decision = {}) {
        const k = this.#kick;
        if (!k)
            throw new Error('Aucun engagement tiré');
        const receiver = this.receiver, physical = this.half === 2 ? other(receiver) : receiver, kicker = other(receiver);
        let setup = k.setup;
        const e = k.effect;
        if (decision.placements !== undefined && e.kind !== 'perfect-defence' && e.kind !== 'quick-snap')
            throw new Error('Placement non applicable');
        if (decision.highKickId !== undefined && e.kind !== 'high-kick')
            throw new Error('Chandelle non applicable');
        if (e.kind === 'riot') {
            const before = this.turns;
            this.#clock.riot(e.roll || undefined);
            this.#log.append('riot', { roll: e.roll, before0: before[0], before1: before[1], after0: this.turns[0], after1: this.turns[1] });
            this.#traceSession('riot-clock-committed');
            if (this.turns.every(n => n === this.#clock.turnsPerHalf)) {
                this.#rng = new Rng(k.rngState);
                this.#kick = null;
                this.#prepared = false;
                return null;
            }
        }
        if (e.kind === 'perfect-defence')
            setup = perfectDefence(setup, kicker, other(physical), decision.placements ?? setup[kicker]);
        else if (e.kind === 'quick-snap')
            setup = quickSnap(setup, receiver, decision.placements ?? []);
        else if (e.kind === 'high-kick' && decision.highKickId !== undefined)
            setup = highKick(setup, receiver, k.landing, decision.highKickId);
        const bonus = e.kind === 'blitz';
        const effect = e.kind === 'weather' ? { ...e, gust: false } : e;
        const applied = effect.kind === 'riot' || effect.kind === 'perfect-defence' || effect.kind === 'quick-snap' || effect.kind === 'high-kick' || bonus ? undefined : effect;
        const first = bonus ? kicker : this.turns[receiver] < this.#clock.turnsPerHalf ? receiver : kicker;
        const d = new Drive({ observe: (operation, state, count) => this.#observeDrive(operation, state, count), teams: this.#teams, first, seed: 0, rngState: k.rngState, reviewSuccessfulRolls: true, weather: this.#weather, reversed: this.half === 2, setup: k.setup, ballCell: k.landing ?? k.target, unavailable: this.#unavailable, rerolls: this.#rerolls, bribes: this.#bribes, kickoffPlacement: setup, kickoffLanding: { receiver, cell: k.landing }, ...(bonus ? { bonusReceiver: receiver } : {}), ...(applied ? { kickoff: applied } : {}), onBonusEnd: () => { this.#clock.beginDrive(receiver); return this.#clock.active; }, onTurnEnd: scorer => { this.#clock.finish(scorer ?? undefined); return this.#clock.active; } });
        this.#drive = d;
        this.#kick = null;
        this.#prepared = false;
        return d;
    }
    finishFixture() { if (this.#clock.phase !== 'finished')
        throw new Error('Match non terminé'); this.#collect(); this.#recordRerollHalfEnd(); }
}
