import { blockInterval, MIN_BOOTSTRAP_BLOCKS } from './bootstrap.js';
import { labManifest } from './config.js';
import { simulateMatch, MatchDiagnosticError } from '../ai/match.js';
import { matchFingerprints, hashCanonical } from '../export/hash.js';
import { validateReplay } from '../replay/replay.js';
export const CAMPAIGN_PAIRS = ['HH', 'OO', 'EE', 'HO', 'HE', 'OE'];
export const CAMPAIGN_LEVELS = ['AA', 'BA', 'CA', 'CB', 'BB', 'CC'];
const unique = (v, allowed) => Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && allowed.includes(x)) && new Set(v).size === v.length;
// Bijective uint32 mixing of master + block, same across cells. Experimental domain only.
export function campaignSeed(master, block) {
    let x = (master + Math.imul(block + 1, 0x9e3779b9)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return (x ^ (x >>> 15)) >>> 0;
}
export function campaignPlan(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input))
        throw Error('Configuration campagne attendue');
    const q = input;
    if (Object.keys(q).some(k => !['pairs', 'comparisons', 'masterSeed', 'blocks', 'turnsPerHalf', 'versions', 'v2Budgets'].includes(k)))
        throw Error('Paramètre campagne inconnu ou qualification interdite');
    if (!unique(q.pairs, CAMPAIGN_PAIRS) || !unique(q.comparisons, CAMPAIGN_LEVELS))
        throw Error('Paires ou comparaisons invalides');
    if (typeof q.masterSeed !== 'number' || !Number.isInteger(q.masterSeed) || q.masterSeed < 0 || q.masterSeed > 0xffffffff)
        throw Error('Graine maîtresse uint32 requise');
    if (typeof q.blocks !== 'number' || !Number.isInteger(q.blocks) || q.blocks < 1 || q.blocks > 10)
        throw Error('1 à 10 blocs diagnostiques requis');
    const duration = q.turnsPerHalf === undefined ? {} : { turnsPerHalf: labManifest({ teams: ['H', 'O'], levels: ['A', 'A'], seed: 0, receiver: 0, turnsPerHalf: q.turnsPerHalf }).config.turnsPerHalf };
    const ai = labManifest({ teams: ['H', 'O'], levels: ['A', 'A'], seed: 0, receiver: 0, ...(q.versions === undefined ? {} : { versions: q.versions }), ...(q.v2Budgets === undefined ? {} : { v2Budgets: q.v2Budgets }) }).config;
    const request = { ...duration, ...(ai.versions ? { versions: ai.versions } : {}), ...(ai.v2Budgets ? { v2Budgets: ai.v2Budgets } : {}), pairs: CAMPAIGN_PAIRS.filter(p => q.pairs.includes(p)), comparisons: CAMPAIGN_LEVELS.filter(c => q.comparisons.includes(c)), masterSeed: q.masterSeed, blocks: q.blocks };
    const cases = [];
    for (const pair of request.pairs)
        for (const comparison of request.comparisons)
            for (let block = 0; block < request.blocks; block++)
                for (let orientation = 0; orientation < 8; orientation++) {
                    const assignment = (orientation >> 2) & 1, swap = (orientation >> 1) & 1, receive = orientation & 1;
                    const order = swap ? [1, 0] : [0, 1];
                    const teams = [pair[order[0]], pair[order[1]]];
                    const candidateSide = (assignment ^ swap);
                    const levels = (candidateSide === 0 ? [comparison[0], comparison[1]] : [comparison[1], comparison[0]]);
                    const config = { ...duration, teams, levels, ...(request.versions ? { versions: candidateSide === 0 ? request.versions : [request.versions[1], request.versions[0]] } : {}), ...(request.v2Budgets ? { v2Budgets: candidateSide === 0 ? request.v2Budgets : [request.v2Budgets[1], request.v2Budgets[0]] } : {}), seed: campaignSeed(request.masterSeed, block), receiver: receive };
                    cases.push({ id: pair + '-' + comparison + '-' + String(block + 1).padStart(2, '0') + '-' + orientation, pair, comparison, block, orientation, candidateSide, config });
                }
    return { schema: 'bb-campaign-plan-v1', qualification: 'diagnostic-only', seedDerivation: 'bb-lab-mix32-v1', request, cases, limitations: ['G0–G4 non qualifiés : G5/G6 non autorisés.', 'Orientations miroir potentiellement identiques ; aucune indépendance statistique présumée.', 'Réception initiale imposée.', 'Graines diagnostiques non réservées à une évaluation finale.', 'Aucun seuil de sélection P05 appliqué.'] };
}
export async function runCampaignCase(c) {
    try {
        const m = labManifest(c.config), r = simulateMatch(m.teams, m.config.levels, m.config.seed, m.config.receiver, undefined, m.config.turnsPerHalf, undefined, m.config.versions ? { versions: m.config.versions, ...(m.config.v2Budgets ? { v2Budgets: m.config.v2Budgets } : {}) } : undefined);
        validateReplay(r.replay);
        return { id: c.id, status: 'success', ...(r.v2xDiagnostics ? { v2xCombatBudgetRefusals: [0, 1].map(side => r.v2xDiagnostics.filter(d => d.side === side).reduce((n, d) => n + d.combatBudgetRefusals, 0)), v2xTurns: [0, 1].map(side => r.v2xDiagnostics.filter(d => d.side === side).length) } : {}), score: r.score, turns: r.turns, expanded: r.expanded, turnovers: r.statistics.teams.map(t => t.turnovers), touchdowns: r.statistics.teams.map(t => t.touchdowns), frames: r.replay.j2.frames.length, fingerprint: (await matchFingerprints(r)).combined, manifestHash: await hashCanonical(m) };
    }
    catch (e) {
        return { id: c.id, status: 'failure', error: e instanceof Error ? e.message : String(e), phase: e instanceof MatchDiagnosticError ? e.phase : null, step: e instanceof MatchDiagnosticError ? e.step : null, partial: e instanceof MatchDiagnosticError ? e.partial : null, diagnostics: e instanceof MatchDiagnosticError ? e.diagnostics : [], ...(e instanceof MatchDiagnosticError && c.config.versions?.includes('V2X') ? { v2xDiagnostics: e.v2xDiagnostics, v2xBonusDiagnostics: e.v2xBonusDiagnostics } : {}) };
    }
}
export function summarizeCampaign(plan, results) {
    const expected = new Map(plan.cases.map(c => [c.id, c])), seen = new Map();
    for (const r of results) {
        if (!expected.has(r.id) || seen.has(r.id))
            throw Error('Résultat inattendu ou dupliqué : ' + r.id);
        if (r.status === 'success' && (r.score.length !== 2 || r.score.some(n => !Number.isInteger(n) || n < 0)))
            throw Error('Score invalide : ' + r.id);
        const config = expected.get(r.id).config;
        if (r.status === 'success' && config.versions?.includes('V2X')) {
            for (const values of [r.v2xCombatBudgetRefusals, r.v2xTurns])
                if (!Array.isArray(values) || values.length !== 2 || values.some((n, i) => !Number.isSafeInteger(n) || n < 0 || (config.versions[i] !== 'V2X' && n !== 0)))
                    throw Error('Diagnostics V2X manquants ou invalides : ' + r.id);
        }
        seen.set(r.id, r);
    }
    // Signed difference between candidate and opponent match points: win +1, draw 0, loss -1.
    const analysis = (cases) => {
        const blocks = [];
        for (let b = 0; b < plan.request.blocks; b++) {
            const subset = cases.filter(c => c.block === b);
            if (!subset.length || subset.some(c => seen.get(c.id)?.status !== 'success'))
                continue;
            const sum = subset.reduce((total, c) => { const r = seen.get(c.id); return total + Math.sign(r.score[c.candidateSide] - r.score[1 - c.candidateSide]); }, 0);
            blocks.push(sum / subset.length);
        }
        const complete = cases.length > 0 && blocks.length === plan.request.blocks;
        return { completeBlocks: blocks.length, plannedBlocks: plan.request.blocks, estimate: complete ? blocks.reduce((a, b) => a + b, 0) / blocks.length : null, interval: complete ? blockInterval(blocks, campaignSeed(plan.request.masterSeed, 0x4253)) : null, reason: !complete ? 'incomplete' : blocks.length < MIN_BOOTSTRAP_BLOCKS ? 'insufficient-blocks' : null };
    };
    const cells = plan.request.pairs.flatMap(pair => plan.request.comparisons.map(comparison => {
        const cases = plan.cases.filter(c => c.pair === pair && c.comparison === comparison);
        let wins = 0, draws = 0, losses = 0, failed = 0, missing = 0, tdFor = 0, tdAgainst = 0, turnovers = 0, expanded = 0, combatBudgetRefusals = 0, v2xTurns = 0, opponentCombatBudgetRefusals = 0, opponentV2xTurns = 0, goalsFor = 0, goalsAgainst = 0, opponentTurnovers = 0;
        for (const c of cases) {
            const r = seen.get(c.id);
            if (!r) {
                missing++;
                continue;
            }
            if (r.status === 'failure') {
                failed++;
                continue;
            }
            const a = r.score[c.candidateSide], b = r.score[1 - c.candidateSide];
            goalsFor += a;
            goalsAgainst += b;
            opponentTurnovers += r.turnovers[1 - c.candidateSide];
            if (a > b)
                wins++;
            else if (a === b)
                draws++;
            else
                losses++;
            tdFor += r.touchdowns[c.candidateSide];
            tdAgainst += r.touchdowns[1 - c.candidateSide];
            turnovers += r.turnovers[c.candidateSide];
            expanded += r.expanded;
            combatBudgetRefusals += r.v2xCombatBudgetRefusals?.[c.candidateSide] ?? 0;
            v2xTurns += r.v2xTurns?.[c.candidateSide] ?? 0;
            opponentCombatBudgetRefusals += r.v2xCombatBudgetRefusals?.[1 - c.candidateSide] ?? 0;
            opponentV2xTurns += r.v2xTurns?.[1 - c.candidateSide] ?? 0;
        }
        const successful = wins + draws + losses;
        return { pair, comparison, expected: cases.length, successful, failed, missing, wins, draws, losses, matchPoints: successful ? (wins + 0.5 * draws) / successful : null, scoreDifference: successful ? (wins - losses) / successful : null, tdFor, tdAgainst, turnovers, expanded, ...(plan.request.versions ? { goalsFor, goalsAgainst, opponentTurnovers } : {}), ...(plan.request.versions?.includes('V2X') ? { combatBudgetRefusals: plan.request.versions[0] === 'V2X' ? combatBudgetRefusals : null, v2xTurns: plan.request.versions[0] === 'V2X' ? v2xTurns : null, opponentCombatBudgetRefusals: plan.request.versions[1] === 'V2X' ? opponentCombatBudgetRefusals : null, opponentV2xTurns: plan.request.versions[1] === 'V2X' ? opponentV2xTurns : null } : {}), complete: failed === 0 && missing === 0, analysis: analysis(cases) };
    }));
    const mirrorPairs = ['HH', 'OO', 'EE'];
    const mirror = plan.request.comparisons.map(comparison => ({
        comparison, pairs: mirrorPairs,
        ...(!mirrorPairs.every(p => plan.request.pairs.includes(p)) ? { completeBlocks: 0, plannedBlocks: plan.request.blocks, estimate: null, interval: null, reason: 'missing-mirror-pairs' } : analysis(plan.cases.filter(c => mirrorPairs.includes(c.pair) && c.comparison === comparison)))
    }));
    return { schema: 'bb-campaign-summary-v1', qualification: 'diagnostic-only', expected: plan.cases.length, successful: results.filter(r => r.status === 'success').length, failed: results.filter(r => r.status === 'failure').length, missing: plan.cases.length - results.length, complete: cells.every(c => c.complete), cells, mirror, limitations: [...plan.limitations, 'Écart signé candidat-adversaire : victoire +1, nul 0, défaite -1. IC95 percentile descriptif, minimum cinq blocs complets ; aucun IC si cellule incomplète. Agrégat miroir HH/OO/EE à poids égaux, rééchantillonnage commun des blocs.'] };
}
