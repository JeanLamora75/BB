import type { TacticalView } from '../paths.js';
import type { DestinationCandidate, DestinationSet } from './destinations.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export type CarrierRole = 'score' | 'recover' | 'reliable-progress' | 'ambitious-progress' | 'escape' | 'flank' | 'retreat' | 'prepare';
export type CarrierDestination = Readonly<{
    candidate: DestinationCandidate;
    roles: readonly CarrierRole[];
    goalDistance: number;
    originZones: number;
    destinationZones: number;
    nearbyProtectors: readonly number[];
    opponentArrivalActors: readonly number[];
    opponentArrivalUnknown: readonly number[];
    opponentCoverageIncomplete: boolean;
}>;
export declare function classifyCarrierDestinations(view: TacticalView, set: DestinationSet, snapshot: Snapshot, reliableThreshold?: number): readonly CarrierDestination[];
export {};
