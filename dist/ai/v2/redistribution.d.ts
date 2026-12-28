import { SearchBudget, type TacticalView, type Path } from '../paths.js';
import { DecisionPathCache } from './path-cache.js';
import { tacticalRole } from './player-fit.js';
export type RedistributionOpportunity = Readonly<{
    receiver: number;
    advance: number;
    projectedGain: number;
    lateralShift: number;
    flankGain: number;
    role: ReturnType<typeof tacticalRole>;
    route: Path;
}>;
export declare function flankPressure(v: TacticalView, at: number): number;
export declare function assessRedistribution(v: TacticalView, receiver: number, budget: SearchBudget, cache?: DecisionPathCache): RedistributionOpportunity | null;
