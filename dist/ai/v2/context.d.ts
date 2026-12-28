import type { TacticalView } from '../paths.js';
export type Possession = 'own' | 'enemy' | 'loose' | 'other';
export type TacticalContextV2 = Readonly<{
    view: TacticalView;
    possession: Possession;
    carrierId: number | null;
    turnsRemaining: number | null;
    scoreMargin: number | null;
}>;
export declare function analyzeContext(view: TacticalView): TacticalContextV2;
export declare function scoringHorizon(distance: number, currentMovement: number, futureMovement: number): number | null;
