import { cell, neighbors, SKILLS } from '../index.js';
import { MatchSession } from '../match/session.js';
import { validateSetup } from '../match/rules.js';
import { diagnoseTurn } from './search.js';
import { settleDice } from './policy-a.js';
import { teamStats } from '../stats/team.js';
import { ReplayRecorder, makeReplay } from '../replay/replay.js';
const other = (s) => s === 0 ? 1 : 0;
const formation = [[12, 5], [12, 7], [12, 9], [10, 3], [10, 11], [9, 5], [9, 9], [7, 7], [6, 4], [6, 10], [4, 7]];
export function autoSetup(available, physical) {
    const result = [...available].sort((a, b) => a - b).slice(0, 11).map((id, i) => { const [x, y] = formation[i]; return { id, cell: cell(physical === 0 ? x : 25 - x, y) }; });
    validateSetup(physical, available.length, result.map(p => p.cell));
    return result;
}
export function settleLanding(d) {
    for (let i = 0; d.landingActive && i < 2048; i++) {
        if (d.pending) {
            settleDice(d);
            continue;
        }
        const choices = [...d.touchbackOptions()];
        if (!choices.length)
            throw new Error('Retombée sans décision disponible');
        choices.sort((a, b) => { const score = (id) => { const p = d.player(id); return (p.status === 'standing' ? 100 : 0) + p.player.profile.ag * 3 + p.player.profile.ma + Number(p.player.profile.skills.includes(SKILLS.SureHands)) * 2; }; return score(b) - score(a) || a - b; });
        d.awardTouchback(choices[0]);
    }
    if (d.landingActive)
        throw new Error('Limite retombée');
}
export class MatchDiagnosticError extends Error {
    diagnostics;
    phase;
    step;
    partial;
    constructor(message, diagnostics, phase, step, partial = null) {
        super(message);
        this.diagnostics = diagnostics;
        this.phase = phase;
        this.step = step;
        this.partial = partial;
        this.name = 'MatchDiagnosticError';
    }
}
export function simulateMatch(teams, levels, seed, receiver, onProgress, turnsPerHalf = 8) {
    const s = new MatchSession(teams, seed, receiver, turnsPerHalf);
    let expanded = 0;
    const aiDiagnostics = [];
    const recorder = new ReplayRecorder(s);
    const partial = () => ({ events: s.events(), frames: recorder.frames(), score: s.score, turns: s.turns });
    const maxSteps = 256 * Math.ceil(turnsPerHalf / 8);
    for (let steps = 1; steps <= maxSteps; steps++) {
        const phase = s.phase;
        try {
            onProgress?.({ half: s.half, turns: [...s.turns], phase, step: steps });
            if (s.phase === 'finished') {
                s.finishFixture();
                const events = s.events(), score = s.score;
                recorder.capture('match-end');
                const result = { score, turns: s.turns, steps, expanded, events, statistics: teamStats(events, teams, score), aiDiagnostics };
                return { ...result, replay: makeReplay(teams, levels, seed, receiver, result, recorder.frames(), turnsPerHalf) };
            }
            if (s.phase === 'setup' || s.phase === 'half-time') {
                const available = s.prepare();
                recorder.capture('prepare');
                if (!available[0].length || !available[1].length) {
                    s.emptyRestart();
                    recorder.capture('empty-restart');
                    continue;
                }
                const physical = s.half === 2 ? other(s.receiver) : s.receiver;
                const setup = [autoSetup(available[0], s.half === 2 ? 1 : 0), autoSetup(available[1], s.half === 2 ? 0 : 1)];
                s.drawKickoff(setup, cell(physical === 0 ? 6 : 19, 7));
                recorder.capture('kickoff-draw');
                const k = s.kickoffPending;
                // Optional kickoff choices use a deterministic conservative policy.
                if (k.effect.kind === 'high-kick' && k.landing !== null && !setup.flat().some(p => p.cell === k.landing)) {
                    const id = setup[s.receiver].filter(p => !setup[other(s.receiver)].some(q => neighbors(q.cell).includes(p.cell))).sort((a, b) => a.id - b.id)[0]?.id;
                    s.resolveKickoff(id === undefined ? {} : { highKickId: id });
                }
                else
                    s.resolveKickoff();
                recorder.attach();
                recorder.capture('kickoff-resolved');
                continue;
            }
            const d = s.drive;
            if (!d)
                throw new Error('Drive absent');
            if (d.landingActive) {
                settleLanding(d);
                continue;
            }
            const half = s.half, turnCounters = s.turns;
            const result = diagnoseTurn(d, levels[d.side], undefined, { half, turns: turnCounters, score: s.score, turnsPerHalf });
            expanded += result.expanded;
            aiDiagnostics.push({ ...result, half, step: steps, turnCounters });
            if (!result.ended)
                throw new MatchDiagnosticError('Tour bloqué : ' + (result.error ?? result.reason), aiDiagnostics, phase, steps, partial());
            d.assertConsistent();
        }
        catch (e) {
            if (e instanceof MatchDiagnosticError)
                throw e;
            throw new MatchDiagnosticError(e instanceof Error ? e.message : String(e), aiDiagnostics, phase, steps, partial());
        }
    }
    throw new MatchDiagnosticError('Limite de sécurité du match dépassée', aiDiagnostics, s.phase, maxSteps, partial());
}
