import { simulateMatch, MatchDiagnosticError } from '../ai/match.js';
import { tacticalReport } from '../lab/tactical-report.js';
import { individualStats } from '../stats/individual.js';
import { canonicalJson } from './canonical.js';
export { canonicalJson } from './canonical.js';
export function csvTable(columns, rows) {
    const escape = (v) => {
        if (v === null || v === undefined)
            return '';
        let s = typeof v === 'object' ? canonicalJson(v) : String(v);
        // Protect text cells from spreadsheet formula injection. Numeric cells retain their sign.
        if (typeof v === 'string' && /^[\s]*[=+@-]/.test(s))
            s = "'" + s;
        return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
    };
    return [columns.map(escape).join(','), ...rows.map(r => { if (r.length !== columns.length)
            throw new Error('Colonnes CSV incompatibles'); return r.map(escape).join(','); })].join('\r\n') + '\r\n';
}
const playersColumns = ['id', 'side', 'rosterId', 'actions', 'byAction', 'touchdowns', 'pickups', 'catches', 'passesAttempted', 'accurateThrows', 'completedPasses', 'interceptions', 'blocks', 'fouls', 'knockdownsSuffered', 'teamRerolls', 'skillRerolls', 'injuriesCaused', 'casualtiesCredited', 'eventStarPlayerPoints', 'starPlayerPoints'];
const teamsColumns = ['side', 'teamId', 'score', 'result', 'automaticPoints', 'touchdowns', 'actions', 'byAction', 'pickups', 'catches', 'handoffs', 'passesAttempted', 'accurateThrows', 'completedPasses', 'interceptions', 'casualtiesCredited', 'eventStarPlayerPoints', 'blocks', 'fouls', 'knockdownsSuffered', 'teamRerolls', 'skillRerolls', 'unattributedTeamRerolls', 'turnovers', 'turnoverSignals', 'turnoversByCause', 'bonusTurnovers', 'koSuffered', 'injuriesSuffered', 'stunsSuffered', 'ejections', 'koRecoveries', 'possessionTurnStarts', 'ballRecoveriesAndCatches'];
const aiColumns = ['half', 'step', 'side', 'level', 'bonus', 'turnCounters', 'budgetLimit', 'budgetBefore', 'budgetAfter', 'expanded', 'depthReached', 'projections', 'decisions', 'actions', 'ended', 'reason', 'error', 'budgetExhausted', 'budgetStops', 'fallbackExpanded', 'fallbackDecisions', 'fallbackExamined'];
export function exportMatch(result) {
    const individual = individualStats(result.events, result.replay.metadata.teams);
    const tactical = tacticalReport(result);
    const archive = { tactical, schema: 'bb-match-export-v1', status: 'success', replay: result.replay, individual, summary: { score: result.score, turns: result.turns, steps: result.steps, expanded: result.expanded } };
    return { archive, json: canonicalJson(archive), tacticalJson: canonicalJson(tactical),
        ...(result.v2xDiagnostics ? { v2xCsv: csvTable(['half', 'step', 'side', 'actions', 'reason', 'combatBudgetRefusals', 'projectionEvents', 'executionEvents', 'budget', 'participation'], result.v2xDiagnostics.map(d => [d.half, d.step, d.side, d.actions, d.reason, d.combatBudgetRefusals, d.projectionEvents, d.executionEvents, d.budget, d.participation])) } : {}),
        playersCsv: csvTable(playersColumns, individual.players.map(p => playersColumns.map(k => p[k]))),
        teamsCsv: csvTable(teamsColumns, result.statistics.teams.map(p => teamsColumns.map(k => p[k]))),
        aiCsv: csvTable(aiColumns, result.aiDiagnostics.map(p => aiColumns.map(k => p[k]))),
        eventsCsv: csvTable(['seq', 'version', 'type', 'data'], result.events.map(e => [e.seq, e.version, e.type, e.data])) };
}
export function simulateExport(teams, levels, seed, receiver, options) {
    try {
        return exportMatch(simulateMatch(teams, levels, seed, receiver, undefined, 8, undefined, options));
    }
    catch (e) {
        const failure = { schema: 'bb-match-export-v1', status: 'failure', metadata: { teams, levels, seed, receiver, ...(options ? { aiOptions: options } : {}) }, error: { message: e instanceof Error ? e.message : String(e), phase: e instanceof MatchDiagnosticError ? e.phase : null, step: e instanceof MatchDiagnosticError ? e.step : null }, diagnostics: e instanceof MatchDiagnosticError ? e.diagnostics : [], partial: e instanceof MatchDiagnosticError ? e.partial : null, ...(e instanceof MatchDiagnosticError && (options?.versions.includes('V2X') || e.v2xDiagnostics.length || e.v2xBonusDiagnostics.length) ? { v2xDiagnostics: e.v2xDiagnostics, v2xBonusDiagnostics: e.v2xBonusDiagnostics } : {}), limitations: ['Pas de résultat de match réussi ; données partielles non certifiées comme replay complet.'] };
        return { archive: failure, json: canonicalJson(failure) };
    }
}
