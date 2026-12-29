import { SearchBudget, type Path, type TacticalView } from '../paths.js';
import { DecisionPathCache } from './path-cache.js';
export type ReachCell = Readonly<{
    at: number;
    theoretical: boolean;
    status: 'reachable' | 'not-found' | 'unknown' | 'ineligible';
    paths: readonly Path[];
}>;
export type PlayerReachMap = Readonly<{
    player: number;
    cells: readonly ReachCell[];
    exhausted: boolean;
}>;
export type ReachMap = Readonly<{
    players: readonly PlayerReachMap[];
    expanded: number;
    truncated: boolean;
}>;
export declare function buildReachMap(view: TacticalView, budget: SearchBudget, cache?: DecisionPathCache, missions?: ReadonlyMap<number, readonly number[]>): ReachMap;
