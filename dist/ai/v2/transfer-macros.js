import { coords, neighbors } from '../../index.js';
import { historicalPassRange, HISTORICAL_PASS_CHART, interceptionCandidates, passThreshold } from '../../match/pass.js';
import { eligible, zones } from '../paths.js';
import { macroContext, validMacroPath } from './macro-actions.js';
export function generateTransferMacros(view, pool, limit = Number.MAX_SAFE_INTEGER, ledger, actorId) {
    const actions = [];
    const context = macroContext(view), passAvailable = !view.used.includes('pass'), handoffAvailable = !view.used.includes('handoff');
    if (!Number.isSafeInteger(limit) || limit < 0)
        throw new RangeError('Invalid generation limit');
    let rejected = 0, omitted = 0, exhausted = false;
    const check = () => { if (!ledger || ledger.take('checks'))
        return true; exhausted = true; return false; };
    const counts = {};
    const initial = ledger?.remaining('candidates') ?? Number.MAX_SAFE_INTEGER;
    const ball = view.ball;
    const origins = [...(ball.kind === 'held' ? view.players.filter(p => p.id === ball.player && eligible(view, p) && p.status === 'standing' && p.cell !== null).map(p => p.cell) : []), ...pool.entries.filter(e => e.candidate.path.hasBall).map(e => e.candidate.path.destination)];
    const handoffPossible = handoffAvailable && origins.some(at => view.players.some(p => p.side === view.side && p.status === 'standing' && p.cell !== null && neighbors(at).includes(p.cell) && !(ball.kind === 'held' && p.id === ball.player)));
    const balanced = passAvailable && handoffPossible;
    const quota = (kind) => balanced && ledger ? (kind === 'pass' ? Math.ceil(initial / 2) : Math.floor(initial / 2)) : initial;
    let redistribution = false;
    const deferred = [];
    const admit = (kind) => { if ((counts[kind] ?? 0) >= Math.min(limit, redistribution ? initial : quota(kind))) {
        omitted++;
        return false;
    } if (ledger && !ledger.take('candidates')) {
        exhausted = true;
        omitted++;
        return false;
    } counts[kind] = (counts[kind] ?? 0) + 1; return true; };
    if (context === 'normal' && (passAvailable || handoffAvailable)) {
        const enemy = view.side === 0 ? 1 : 0;
        const add = (path, entry) => {
            if (actorId !== undefined && path.player !== actorId)
                return;
            if (!path.hasBall)
                return;
            if (!check())
                return;
            if (!validMacroPath(view, path, true)) {
                rejected++;
                return;
            }
            if (coords(path.destination)[0] === view.attackX)
                return;
            const actor = view.players.find(p => p.id === path.player);
            const projected = { ...view, players: view.players.map(p => p.id === actor.id ? { ...p, cell: path.destination, status: 'standing' } : p) };
            for (const receiver of projected.players.filter(p => p.id !== actor.id && p.side === view.side && p.status === 'standing' && p.cell !== null)) {
                if (!check())
                    break;
                if (receiver.id === actor.id || receiver.side !== view.side || receiver.status !== 'standing' || receiver.cell === null || receiver.cell === path.destination)
                    continue;
                const target = receiver.cell;
                const canHandoff = handoffAvailable && neighbors(path.destination).includes(target);
                const range = passAvailable ? historicalPassRange(path.destination, target) : null;
                const canPass = range !== null && !(view.weather === 'blizzard' && (range === 'long' || range === 'bomb'));
                const emit = (kind) => {
                    if (!admit(kind))
                        return;
                    const handoff = kind === 'handoff', pass = kind === 'pass';
                    const common = { player: actor.id, path, movementCost: path.spent, movementSuccess: path.success, destination: entry, searchTruncated: entry?.candidate.searchTruncated ?? false, target: receiver.id, terminalCost: 0, receiverZones: zones(projected, enemy, target), receiverActivated: receiver.activated, recoveredBall: view.ball.kind === 'loose' };
                    if (handoff)
                        actions.push(Object.freeze({ ...common, kind: 'handoff', resource: 'handoff', range: null, passThreshold: null, interceptors: Object.freeze([]) }));
                    if (pass && range !== null) {
                        const interceptors = interceptionCandidates(path.destination, target, view.side, projected.players.map(p => ({ id: p.id, side: p.side, cell: p.cell, tackle: p.status === 'standing' })), HISTORICAL_PASS_CHART.interceptionWidth);
                        actions.push(Object.freeze({ ...common, kind: 'pass', resource: 'pass', range, passThreshold: passThreshold(actor.player.profile.ag, range, zones(projected, enemy, path.destination), view.weather), interceptors: Object.freeze(interceptors) }));
                    }
                };
                for (const kind of ['handoff', 'pass']) {
                    if (kind === 'handoff' ? !canHandoff : !canPass)
                        continue;
                    if (ledger && (counts[kind] ?? 0) >= quota(kind) && deferred.length < initial) {
                        deferred.push(() => emit(kind));
                        continue;
                    }
                    emit(kind);
                }
            }
        };
        if (view.ball.kind === 'held') {
            const id = view.ball.player, p = view.players.find(p => p.id === id);
            if (p && eligible(view, p) && p.status === 'standing' && p.cell !== null)
                add(Object.freeze({ player: p.id, destination: p.cell, steps: Object.freeze([]), spent: 0, success: 1, hasBall: true }), null);
        }
        for (const entry of pool.entries) {
            const path = entry.candidate.path;
            if (!path.steps.length || entry.candidate.player !== path.player || entry.candidate.at !== path.destination) {
                rejected++;
                continue;
            }
            add(path, entry);
        }
    }
    redistribution = true;
    for (const emit of deferred) {
        if (!ledger?.remaining('candidates') || !check()) {
            omitted++;
            continue;
        }
        emit();
    }
    return Object.freeze({ actions: Object.freeze(actions), diagnostics: Object.freeze({ context, passAvailable, handoffAvailable, rejected, generationOmitted: omitted, generationTruncated: omitted > 0 || exhausted, searchTruncated: pool.diagnostics.searchTruncated, selectionTruncated: pool.diagnostics.selectionTruncated, passChartQualified: HISTORICAL_PASS_CHART.qualified }) });
}
