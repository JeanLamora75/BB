import { type TacticalView } from '../paths.js';
import type { DestinationCandidate, DestinationSet } from './destinations.js';
export type DefensiveRole = 'pressure-carrier' | 'mark-receiver' | 'screen' | 'cover-pass' | 'recovery-ready' | 'redistribute';
export type DefensiveDestination = Readonly<{
    candidate: DestinationCandidate;
    roles: readonly DefensiveRole[];
    carrierPressureGain: number;
    coveredLanes: readonly number[];
    lostLanes: readonly number[];
    markedReceivers: readonly number[];
    lostReceivers: readonly number[];
    coveredPasses: readonly number[];
    lostPasses: readonly number[];
    recoveryDistance: number | null;
}>;
export declare function classifyDefensiveDestinations(view: TacticalView, set: DestinationSet): readonly DefensiveDestination[];
