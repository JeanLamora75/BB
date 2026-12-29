import type { ComputationBudget } from './computation-budget.js';
import type { TacticalView } from '../paths.js';
import { type DestinationCandidate } from './destinations.js';
import type { TacticalSnapshotSession } from './tactical-snapshot.js';
type Snapshot = ReturnType<TacticalSnapshotSession['snapshot']>;
export declare function diversifyDestinations(input: readonly DestinationCandidate[], limit: number, prioritizeBall?: boolean, missions?: readonly {
    player: number;
    targets: readonly number[];
}[]): Readonly<{
    selected: readonly Readonly<{
        player: number;
        at: number;
        path: import("../paths.js").Path;
        roles: readonly import("./destinations.js").DestinationRole[];
        progress: number;
        enemyZones: number;
        localBalance: number;
        source: "reach-map";
        searchTruncated: boolean;
    }>[];
    unique: number;
    duplicates: number;
    omitted: number;
    actorsAvailable: number;
    actorsSelected: number;
}>;
export declare function buildDestinationPool(view: TacticalView, snapshot: Snapshot, limit?: number, ledger?: ComputationBudget, prioritizeBall?: boolean): Readonly<{
    entries: readonly Readonly<{
        candidate: Readonly<{
            player: number;
            at: number;
            path: import("../paths.js").Path;
            roles: readonly import("./destinations.js").DestinationRole[];
            progress: number;
            enemyZones: number;
            localBalance: number;
            source: "reach-map";
            searchTruncated: boolean;
        }>;
        carrier: Readonly<{
            candidate: DestinationCandidate;
            roles: readonly import("./carrier-destinations.js").CarrierRole[];
            goalDistance: number;
            originZones: number;
            destinationZones: number;
            nearbyProtectors: readonly number[];
            opponentArrivalActors: readonly number[];
            opponentArrivalUnknown: readonly number[];
            opponentCoverageIncomplete: boolean;
        }> | null;
        receiver: Readonly<{
            candidate: DestinationCandidate;
            roles: readonly import("./receiver-destinations.js").ReceiverRole[];
            carrier: number;
            depthAhead: number;
            goalDistance: number;
            distanceToCarrier: number;
            passRange: import("../../match/pass.js").PassRange | null;
            receiverZones: number;
            opponentCoverageIncomplete: boolean;
            opponentArrivalActors: readonly number[];
            opponentArrivalUnknown: readonly number[];
            passUnused: boolean;
            handoffUnused: boolean;
        }> | null;
        support: Readonly<{
            candidate: DestinationCandidate;
            roles: readonly import("./support-destinations.js").SupportRole[];
            blockChanges: readonly import("./support-destinations.js").BlockChange[];
            protectionGain: number;
            clearedForwardCell: number | null;
            newMarks: readonly number[];
            lostMarks: readonly number[];
            overloadGain: number;
        }> | null;
        defense: Readonly<{
            candidate: DestinationCandidate;
            roles: readonly import("./defensive-destinations.js").DefensiveRole[];
            carrierPressureGain: number;
            coveredLanes: readonly number[];
            lostLanes: readonly number[];
            markedReceivers: readonly number[];
            lostReceivers: readonly number[];
            coveredPasses: readonly number[];
            lostPasses: readonly number[];
            recoveryDistance: number | null;
        }> | null;
    }>[];
    diagnostics: Readonly<{
        limit: number;
        generated: number;
        unique: number;
        duplicates: number;
        omitted: number;
        actorsAvailable: number;
        actorsSelected: number;
        classified: number;
        searchTruncated: boolean;
        selectionTruncated: boolean;
        unknownCells: number;
        roleCounts: Readonly<Record<string, number>>;
    }>;
}>;
export {};
