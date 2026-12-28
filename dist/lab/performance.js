import { labManifest } from './config.js';
import { simulateMatch } from '../ai/match.js';
import { validateReplay } from '../replay/replay.js';
import { exportMatch } from '../export/match.js';
import { matchFingerprints } from '../export/hash.js';
export function percentiles(values) {
    if (values.some(v => !Number.isFinite(v) || v < 0))
        throw Error('Durée invalide');
    if (!values.length)
        return null;
    const sorted = [...values].sort((a, b) => a - b);
    const q = (p) => sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)];
    return { count: sorted.length, min: sorted[0], p50: q(.5), p95: q(.95), p99: q(.99), max: sorted[sorted.length - 1], mean: sorted.reduce((a, b) => a + b, 0) / sorted.length, method: 'nearest-rank-v1' };
}
export async function measureMatch(config, now) {
    const m = labManifest(config);
    const start = now(), result = simulateMatch(m.teams, m.config.levels, m.config.seed, m.config.receiver, undefined, m.config.turnsPerHalf, undefined, m.config.versions ? { versions: m.config.versions, ...(m.config.v2Budgets ? { v2Budgets: m.config.v2Budgets } : {}) } : undefined), simEnd = now();
    validateReplay(result.replay);
    const validated = now();
    const ex = exportMatch(result), exported = now();
    const fp = await matchFingerprints(result), hashed = now();
    const durations = { simulationMs: simEnd - start, validationMs: validated - simEnd, exportMs: exported - validated, hashMs: hashed - exported, totalMs: hashed - start };
    if (Object.values(durations).some(v => !Number.isFinite(v) || v < 0))
        throw Error('Horloge non monotone');
    return { schema: 'bb-perf-sample-v1', config: m.config, durations, score: result.score, expanded: result.expanded, frames: result.replay.j2.frames.length, events: result.events.length, fingerprint: fp.combined, archiveCodeUnits: ex.json.length, memoryBytes: null, energy: null };
}
export function performancePlan(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
        throw Error('Configuration benchmark attendue');
    const v = input;
    if (Object.keys(v).some(k => !['teams', 'levels', 'seed', 'warmups', 'samples', 'stability', 'turnsPerHalf', 'versions', 'v2Budgets'].includes(k)))
        throw Error('Paramètre inconnu');
    const base = labManifest({ teams: v.teams, levels: v.levels, seed: v.seed, receiver: 0, ...(v.versions === undefined ? {} : { versions: v.versions }), ...(v.v2Budgets === undefined ? {} : { v2Budgets: v.v2Budgets }), ...(v.turnsPerHalf === undefined ? {} : { turnsPerHalf: v.turnsPerHalf }) }).config;
    const count = (key, min, max) => { const n = v[key]; if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max)
        throw Error('Nombre invalide : ' + key); return n; };
    const warmups = count('warmups', 0, 10), samples = count('samples', 1, 100), stability = count('stability', 0, 50);
    const cases = Array.from({ length: warmups + samples + stability }, (_, i) => ({ id: i + 1, phase: i < warmups ? 'warmup' : i < warmups + samples ? 'sample' : 'stability', config: { ...base, seed: (base.seed + i) >>> 0, receiver: (i % 2) } }));
    return { schema: 'bb-perf-plan-v1', qualification: 'diagnostic-only', base, warmups, samples, stability, cases, limitations: ['Simulation inclut journal et replay J2/J3, sans rendu.', 'Pas de mesure isolée du coût du journal.', 'Taille archive en unités UTF-16, pas mémoire du moteur.', 'Mémoire et énergie non mesurées par ce module.', 'G7 non qualifié ; aucun verdict matériel automatique.'] };
}
