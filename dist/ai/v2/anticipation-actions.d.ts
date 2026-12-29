import type { ComputationBudget } from './computation-budget.js';
import type { CombatPolicy } from './combat-policy.js';
import type { Drive } from '../../match/drive.js';
import { type MatchContext, type TacticalView } from '../paths.js';
import { SnapshotCache } from './snapshot-cache.js';
import { TacticalSnapshotSession } from './tactical-snapshot.js';
import { buildCollectiveDecision } from './collective-budget.js';
import type { TransferMacro } from './transfer-macros.js';
import type { DestinationEntry } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
import { type MacroAction } from './macro-actions.js';
import { type TreeLimits } from './anticipation-tree.js';
import { type PlanProgress } from './collective-plan.js';
export type RegenerationLimits = Readonly<{
    ledger?: ComputationBudget;
    orientMissions?: boolean;
    pathExpansions: number;
    perStatePaths: number;
    states: number;
    destinations: number;
    macros: number;
    collective: NonNullable<Parameters<typeof buildCollectiveDecision>[5]>;
}>;
export type CandidateEnrichment = (view: TacticalView, actions: readonly MacroAction[], entries: readonly DestinationEntry[], combat: readonly CombatMacro[], transfers: readonly TransferMacro[], snapshot: ReturnType<TacticalSnapshotSession['snapshot']>) => Readonly<{
    preferred: readonly MacroAction[];
    plans: readonly PlanProgress[];
    incomplete: boolean;
}>;
export declare function mergeAnticipationPlans(existing: readonly PlanProgress[], generated: readonly PlanProgress[]): readonly Readonly<{
    plan: import("./collective-plan.js").CollectivePlan;
    tasks: readonly import("./collective-plan.js").TaskProgress[];
    state: "active" | "completed" | "abandoned";
    reason: string | null;
}>[];
export declare function createAnticipationRegenerator(limits: RegenerationLimits, enrich?: CandidateEnrichment, snapshots?: SnapshotCache): Readonly<{
    regenerate: (view: TacticalView, bribes?: readonly [number, number], plans?: readonly PlanProgress[]) => {
        actions: Readonly<{
            kind: "end-turn";
            reason: "choice" | "turnover";
        }>[];
        collective: null;
        diagnostics: null;
        incomplete: boolean;
    } | {
        actions: readonly MacroAction[];
        collective: Readonly<{
            decision: Readonly<{
                registry: Readonly<{
                    plans: readonly Readonly<{
                        plan: import("./collective-plan.js").CollectivePlan;
                        tasks: readonly import("./collective-plan.js").TaskProgress[];
                        state: "active" | "completed" | "abandoned";
                        reason: string | null;
                    }>[];
                    reservations: readonly Readonly<{
                        plan: string;
                        task: string;
                        actor: number;
                        key: import("./collective-reservations.js").ReservationKey;
                    }>[];
                    conflicts: readonly Readonly<{
                        requested: import("./collective-reservations.js").Reservation;
                        existing: import("./collective-reservations.js").Reservation;
                    }>[];
                }>;
                direct: readonly MacroAction[];
                scoring: readonly MacroAction[];
                coordinated: readonly {
                    plan: string;
                    task: string;
                    action: MacroAction;
                    reservation: ReturnType<typeof import("./collective-reservations.js").assessReservationConflict>;
                }[];
                omitted: number;
                actorsSelected: number;
            }>;
            diagnostics: Readonly<{
                entriesOmitted: number;
                combatOmitted: number;
                activeOmitted: number;
                openingOmitted: number;
                offenseOmitted: number;
                defenseOmitted: number;
                defensePairs: number;
                defenseTruncated: boolean;
            }>;
        }>;
        incomplete: boolean;
        diagnostics: Readonly<{
            destinations: Readonly<{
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
            macros: Readonly<{
                generationLimit: number;
                generationOmitted: number;
                generationTruncated: boolean;
                context: import("./macro-actions.js").MacroContext;
                searchTruncated: boolean;
                destinationSelectionTruncated: boolean;
                unknownCells: number;
                resources: Readonly<{
                    blitz: boolean;
                    pass: boolean;
                    handoff: boolean;
                    foul: boolean;
                    teamReroll: boolean;
                    bribes: number | null;
                }>;
                passChartQualified: false;
                rejected: number;
                limit: number;
                generated: number;
                unique: number;
                duplicates: number;
                omitted: number;
                selectionTruncated: boolean;
                actorsAvailable: number;
                actorsSelected: number;
                familiesAvailable: number;
                familiesSelected: number;
                targetsAvailable: number;
                targetsSelected: number;
                availableByKind: Readonly<Record<string, number>>;
                selectedByKind: Readonly<Record<string, number>>;
            }>;
        }>;
    };
    usage: () => Readonly<{
        states: number;
        pathExpansions: number;
        skipped: number;
        snapshotCache: Readonly<{
            hits: number;
            misses: number;
            savedExpansions: number;
            evictions: number;
            entries: number;
        }>;
    }>;
}>;
export declare function buildRegeneratedAnticipation(source: Drive, match: MatchContext, tree: TreeLimits, limits: RegenerationLimits, enrich?: CandidateEnrichment, active?: readonly PlanProgress[], snapshots?: SnapshotCache, policy?: CombatPolicy): Readonly<{
    regeneration: Readonly<{
        states: number;
        pathExpansions: number;
        skipped: number;
        snapshotCache: Readonly<{
            hits: number;
            misses: number;
            savedExpansions: number;
            evictions: number;
            entries: number;
        }>;
    }>;
    rootDiagnostics: Readonly<{
        destinations: Readonly<{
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
        macros: Readonly<{
            generationLimit: number;
            generationOmitted: number;
            generationTruncated: boolean;
            context: import("./macro-actions.js").MacroContext;
            searchTruncated: boolean;
            destinationSelectionTruncated: boolean;
            unknownCells: number;
            resources: Readonly<{
                blitz: boolean;
                pass: boolean;
                handoff: boolean;
                foul: boolean;
                teamReroll: boolean;
                bribes: number | null;
            }>;
            passChartQualified: false;
            rejected: number;
            limit: number;
            generated: number;
            unique: number;
            duplicates: number;
            omitted: number;
            selectionTruncated: boolean;
            actorsAvailable: number;
            actorsSelected: number;
            familiesAvailable: number;
            familiesSelected: number;
            targetsAvailable: number;
            targetsSelected: number;
            availableByKind: Readonly<Record<string, number>>;
            selectedByKind: Readonly<Record<string, number>>;
        }>;
    }> | null;
    rootPlans: readonly Readonly<{
        plan: import("./collective-plan.js").CollectivePlan;
        tasks: readonly import("./collective-plan.js").TaskProgress[];
        state: "active" | "completed" | "abandoned";
        reason: string | null;
    }>[];
    rootLinks: (action: MacroAction) => readonly {
        plan: PlanProgress;
        task: string;
    }[];
    root: Readonly<{
        kind: "leaf";
        reason: import("./anticipation-tree.js").LeafReason;
        mass: number;
        depth: number;
        outcome: import("./anticipation-tree.js").AnticipationOutcome | null;
    }> | Readonly<{
        kind: "decision";
        mass: number;
        depth: number;
        alternatives: readonly import("./anticipation-tree.js").ChanceNode[];
        omittedActions: number;
        generationIncomplete?: boolean;
    }>;
    usage: Readonly<{
        expandedNodes: number;
        replays: number;
        draws: number;
        continuationsSkipped: number;
        mergedOutcomes: number;
        combatBudgetRefusals: number;
    }>;
    reference: import("../../index.js").Side;
}>;
