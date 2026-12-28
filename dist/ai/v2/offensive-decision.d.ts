import type { CombatPolicy } from './combat-policy.js';
import type { Drive } from '../../match/drive.js';
import type { MatchContext } from '../paths.js';
import { type MacroAction } from './macro-actions.js';
import { type OffensiveMemory } from './offensive-context.js';
import { type RegenerationLimits } from './anticipation-actions.js';
import type { TreeLimits } from './anticipation-tree.js';
import { type LeafEvaluationLimits } from './anticipation-evaluation.js';
import type { PlanProgress } from './collective-plan.js';
export type OffensiveLimits = Readonly<{
    tree: TreeLimits;
    regeneration: RegenerationLimits;
    evaluation: LeafEvaluationLimits;
    normalWidth: number;
    enrichmentStates: number;
    protectionChecks: number;
    protectionPlans: number;
    opening: number;
    flanks: number;
    transfers: number;
    receiverPlans: number;
}>;
export declare function interleaveOffensiveFamilies(families: readonly (readonly MacroAction[])[]): readonly MacroAction[];
export declare function decideOffense(source: Drive, match: MatchContext, driveId: string, memory: OffensiveMemory | null, limits: OffensiveLimits, active?: readonly PlanProgress[], policy?: CombatPolicy): Readonly<{
    status: "not-offensive";
    action: null;
    context: Readonly<{
        observation: Readonly<{
            driveId: string;
            side: import("../../index.js").Side;
            half: number;
            turn: number;
            distance: number;
            routeDistance: number | null;
            scoreRoute: number | null;
        }> | null;
        possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
        turnsRemaining: number | null;
        carrierHorizon: number | null;
        withinRemainingTurns: boolean | null;
        coverage: "unavailable" | "partial" | "searched";
        urgent: boolean;
    }>;
    pressure: "normal" | "broaden" | "urgent-broaden";
}> | Readonly<{
    status: "selected" | "defer";
    action: MacroAction | null;
    choice: Readonly<{
        action: MacroAction | null;
        reason: "dominance" | "midpoint-fallback" | "end-turn-fallback" | "defer";
        certifiedWithinModel: boolean;
        interval: import("./anticipation-evaluation.js").ValueInterval | null;
        advantageOverEnd: import("./anticipation-evaluation.js").ValueInterval | null;
    }>;
    context: Readonly<{
        observation: Readonly<{
            driveId: string;
            side: import("../../index.js").Side;
            half: number;
            turn: number;
            distance: number;
            routeDistance: number | null;
            scoreRoute: number | null;
        }> | null;
        possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
        turnsRemaining: number | null;
        carrierHorizon: number | null;
        withinRemainingTurns: boolean | null;
        coverage: "unavailable" | "partial" | "searched";
        urgent: boolean;
    }>;
    rootObservation: null;
    pressure: "normal" | "broaden" | "urgent-broaden";
    width: number;
    tree: Readonly<{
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
    evaluation: Readonly<{
        root: Readonly<{
            interval: import("./anticipation-evaluation.js").ValueInterval;
            alternatives: readonly import("./anticipation-evaluation.js").EvaluatedChance[];
            reason: string;
            exact: boolean;
        }>;
        bounds: Readonly<{
            lower: number;
            upper: number;
        }>;
        reference: import("../../index.js").Side;
        calibrated: false;
        usage: Readonly<{
            states: number;
            pathExpansions: number;
            unknownLeaves: number;
            partialSnapshots: number;
            cacheHits: number;
            cacheMisses: number;
            savedExpansions: number;
            cacheEntries: number;
            snapshotCache: Readonly<{
                hits: number;
                misses: number;
                savedExpansions: number;
                evictions: number;
                entries: number;
            }>;
        }>;
    }>;
    diagnostics: Readonly<{
        comparison: Readonly<{
            choice: Readonly<{
                action: MacroAction | null;
                reason: "dominance" | "midpoint-fallback" | "end-turn-fallback" | "defer";
                certifiedWithinModel: boolean;
                interval: import("./anticipation-evaluation.js").ValueInterval | null;
                advantageOverEnd: import("./anticipation-evaluation.js").ValueInterval | null;
            }>;
            alternatives: readonly Readonly<{
                action: MacroAction;
                interval: Readonly<{
                    lower: number;
                    upper: number;
                }>;
                midpoint: number;
                width: number;
                dominated: boolean;
            }>[];
            calibrated: false;
            scope: "generated-actions-only";
        }>;
        strategies: readonly Readonly<{
            admission: "admitted" | "combat-budget-refused";
            coverage: Readonly<Readonly<{
                lower: number;
                upper: number;
            }>>;
            rootOmittedProbability: number;
            frontierOmittedProbability: number;
            drawOmittedProbability: number;
            pendingProbability: number;
            action: MacroAction;
            interval: Readonly<{
                lower: number;
                upper: number;
            }>;
            midpoint: number;
            width: number;
            dominated: boolean;
        }>[];
        tree: Readonly<{
            decisions: number;
            chances: number;
            leaves: number;
            omittedActions: number;
            incompleteGenerations: number;
            maxDepth: number;
            combatBudgetRefusals: number;
            leafReasons: Readonly<Record<string, number>>;
        }>;
    }>;
    enrichment: Readonly<{
        states: number;
        skipped: number;
    }>;
    requiresReplan: true;
}>;
