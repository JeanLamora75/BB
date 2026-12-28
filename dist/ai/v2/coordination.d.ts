import { DecisionPathCache } from './path-cache.js';
import { SearchBudget, type Path, type TacticalView } from '../paths.js';
export type SupportGeometry = Readonly<{
    destination: number;
    adjacentEnemies: number;
    occupiedCorners: readonly number[];
    openCorners: readonly number[];
    coveredApproaches: number;
    exposedApproaches: number;
}>;
export declare function assessSupport(view: TacticalView, carrierId: number, destination: number): SupportGeometry;
export declare function chooseSupport(view: TacticalView, carrier: Path, budget: SearchBudget, diagnostic?: {
    truncated: boolean;
}, cache?: DecisionPathCache, rebuild?: boolean): Path | null;
export declare function choosePostProgressSupport(view: TacticalView, budget: SearchBudget, diagnostic: {
    truncated: boolean;
}, cache?: DecisionPathCache): Path | null;
export declare function chooseCorridor(view: TacticalView, carrierId: number, baseline: number, budget: SearchBudget, cache?: DecisionPathCache): {
    path: Path;
    destination: number;
} | null;
export type CageMobility = Readonly<{
    state: 'open' | 'needs-clearance' | 'blocked';
    forwardCells: readonly number[];
    safeForwardCells: readonly number[];
    alliedObstructions: readonly number[];
    enemyObstructions: readonly number[];
    markedForwardCells: readonly number[];
    support: SupportGeometry;
}>;
export declare function assessCageMobility(view: TacticalView): CageMobility | null;
