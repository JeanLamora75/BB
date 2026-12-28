import { SearchBudget, type TacticalView, type Path } from '../paths.js';
import { type ReachMap } from './reach-map.js';
import { DecisionPathCache } from './path-cache.js';
export type BlitzThreat = Readonly<{
    attacker: number;
    target: number;
    origin: number;
    path: Path;
    approach: number;
    knockdown: number;
    turnover: number;
}>;
export type ThreatMap = Readonly<{
    reach: ReachMap | null;
    blitzes: readonly BlitzThreat[];
    truncated: boolean;
    expanded: number;
    context: 'projected' | 'unavailable';
}>;
export declare function projectOpponent(view: TacticalView): TacticalView | null;
export declare function buildThreatMap(view: TacticalView, budget: SearchBudget, cache?: DecisionPathCache, projected?: TacticalView | null): ThreatMap;
