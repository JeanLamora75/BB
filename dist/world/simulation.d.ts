import type { WorldRepository } from './repository.js';
export type SimulationRepository = Pick<WorldRepository, 'getRegions' | 'getDestinations'>;
export type Access = 'accessible' | 'locked';
export type LockReason = 'region-locked' | 'destination-locked';
export type SimulatedTeam = Readonly<{
    id: string;
    name: string;
    destinationId: string;
}>;
export type Scenario = Readonly<{
    id: string;
    accessibleRegionIds: readonly string[];
    lockedDestinationIds: readonly string[];
    teams: readonly SimulatedTeam[];
}>;
export type RegionState = Readonly<{
    regionId: string;
    access: Access;
}>;
export type DestinationState = Readonly<{
    destinationId: string;
    regionId: string;
    access: Access;
    lockReason: LockReason | null;
    teams: readonly SimulatedTeam[];
}>;
export type ChallengeResult = Readonly<{
    ok: true;
    challenge: Readonly<{
        kind: 'simulated';
        scenarioId: string;
        destinationId: string;
        opponentId: string;
    }>;
}> | Readonly<{
    ok: false;
    reason: LockReason | 'unknown-destination' | 'no-teams' | 'invalid-opponent';
}>;
export type PilotScenarioId = 'S01' | 'S03' | 'S05' | 'S07' | 'S09';
export declare class WorldSimulation {
    #private;
    readonly scenarioId: string;
    constructor(repository: SimulationRepository, scenario: Scenario);
    getRegions(): readonly RegionState[];
    getRegion(id: string): RegionState | undefined;
    getDestination(id: string): DestinationState | undefined;
    getDestinationsForRegion(id: string): readonly DestinationState[];
    simulateChallenge(destinationId: string, opponentId: string): ChallengeResult;
}
export declare function createPilotScenario(repository: SimulationRepository, id: PilotScenarioId): Scenario;
