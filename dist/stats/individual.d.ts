import type { Event, Side, Team } from '../index.js';
/** Projection conservatrice du journal v1. Aucun événement hypothétique d'IA. */
export interface IndividualStats {
    readonly id: number;
    readonly side: Side;
    readonly rosterId: string;
    readonly actions: number;
    readonly byAction: Readonly<Record<string, number>>;
    readonly touchdowns: number;
    readonly pickups: number;
    readonly catches: number;
    readonly passesAttempted: number;
    readonly accurateThrows: number;
    /** Null : la causalité passe -> réception n'est pas certifiée en v1. */
    readonly completedPasses: number | null;
    readonly interceptions: number | null;
    readonly blocks: number;
    readonly fouls: number;
    readonly knockdownsSuffered: number;
    readonly teamRerolls: number;
    readonly skillRerolls: number;
    readonly injuriesCaused: null;
    readonly casualtiesCredited: number | null;
    readonly eventStarPlayerPoints: number | null;
    readonly starPlayerPoints: null;
}
export interface IndividualReport {
    readonly schema: 'bb-individual-stats-v1';
    readonly players: readonly IndividualStats[];
    readonly limitations: readonly string[];
    readonly coverage: 'causal-v1' | 'legacy-incomplete';
    readonly unassigned: Readonly<Record<string, number>>;
}
export declare function individualStats(events: readonly Event[], teams: readonly [Team, Team]): IndividualReport;
