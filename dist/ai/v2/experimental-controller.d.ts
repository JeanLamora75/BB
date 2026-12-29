import type { IndividualBudgetPool } from './individual-budget.js';
import { ComputationBudget, type ComputationCounts } from './computation-budget.js';
import type { Drive } from '../../match/drive.js';
import { type MatchContext } from '../paths.js';
import { type MacroAction } from './macro-actions.js';
import { type OffensiveLimits } from './offensive-decision.js';
import { type DefensiveLimits } from './defensive-decision.js';
import { type OffensiveMemory } from './offensive-context.js';
import type { PlanProgress } from './collective-plan.js';
export type ExperimentalLimits = Readonly<{
    offense: OffensiveLimits;
    defense: DefensiveLimits;
    budget?: ComputationCounts;
    individualBudgetPercent?: number;
    fallback?: Partial<ComputationCounts>;
}>;
export type ExperimentalState = Readonly<{
    driveId: string;
    memory: OffensiveMemory | null;
    plans: readonly PlanProgress[];
}>;
export declare function combatReplayAllowance(ledger: ComputationBudget, replays: number): {
    paths: number;
    checks: number;
    candidates: number;
};
export declare function experimentalDecision(d: Drive, match: MatchContext, state: ExperimentalState, limits: ExperimentalLimits, parent?: ComputationBudget, combatCap?: {
    paths: number;
    checks: number;
    candidates: number;
}, wallets?: IndividualBudgetPool): {
    status: "selected";
    action: MacroAction;
    state: Readonly<{
        driveId: string;
        memory: OffensiveMemory | null;
        plans: readonly PlanProgress[];
    }>;
    detail: null;
    fallbackUsed?: never;
    projectionEvents?: never;
    budget?: never;
} | {
    status: "unsupported";
    action: null;
    state: Readonly<{
        driveId: string;
        memory: OffensiveMemory | null;
        plans: readonly PlanProgress[];
    }>;
    detail: null;
    fallbackUsed?: never;
    projectionEvents?: never;
    budget?: never;
} | {
    status: "selected" | "defer";
    action: import("./macro-actions.js").MoveMacro | null;
    state: Readonly<{
        memory: Readonly<{
            intent?: import("./offensive-context.js").OffensiveIntent;
            intentTurn?: number;
            last: import("./offensive-context.js").OffensiveObservation;
            bestDistance: number;
            bestRouteDistance: number | null;
            bestScoreRoute: number | null;
            stagnantTurns: number;
            observedTurns: number;
            turnImproved: boolean;
        }> | null;
        driveId: string;
        plans: readonly PlanProgress[];
    }>;
    detail: null;
    fallbackUsed: boolean;
    projectionEvents: Readonly<{}>;
    budget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }>;
} | {
    status: "selected" | "defer";
    action: MacroAction | null;
    state: Readonly<{
        memory: Readonly<{
            intent?: import("./offensive-context.js").OffensiveIntent;
            intentTurn?: number;
            last: import("./offensive-context.js").OffensiveObservation;
            bestDistance: number;
            bestRouteDistance: number | null;
            bestScoreRoute: number | null;
            stagnantTurns: number;
            observedTurns: number;
            turnImproved: boolean;
        }> | null;
        driveId: string;
        plans: readonly PlanProgress[];
    }>;
    detail: Readonly<{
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
    }> | Readonly<{
        status: "offensive-transition" | "not-defensive";
        action: null;
        context: Readonly<{
            normal: boolean;
            possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            side: import("../../index.js").Side;
            enemy: 0 | 1;
            half: number | null;
            scoreMargin: number | null;
            opponentTurnsRemaining: number | null;
            protectLead: boolean;
            carrier: Readonly<{
                player: number;
                cell: number;
                distance: number;
                horizon: number | null;
                deadline: boolean | null;
                immediateGeometry: boolean;
                bestConditionalScoreRoute: number | null;
                coverage: "unavailable" | "partial" | "searched";
                pressure: number;
            }> | null;
            receivers: readonly Readonly<{
                deadline: Readonly<{
                    horizon: number | null;
                    urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
                }>;
                passRange: import("../../match/pass.js").PassRange | null;
                marking: number;
                conditional: true;
                player: number;
                cell: number;
                distance: number;
                reach: number;
                advanced: boolean;
                scoringReach: boolean;
                marked: boolean;
            }>[];
            lanes: readonly Readonly<{
                critical: boolean;
                defenders: readonly number[] | null;
                cell: number;
                distance: number;
                coverage: number;
                occupiedByDefender: boolean;
                occupiedByOpponent: boolean;
            }>[];
            coverage: "unavailable" | "partial" | "searched";
            urgent: boolean;
            conditional: true;
        }>;
        phase: "unresolved" | "offense";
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
            normal: boolean;
            possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            side: import("../../index.js").Side;
            enemy: 0 | 1;
            half: number | null;
            scoreMargin: number | null;
            opponentTurnsRemaining: number | null;
            protectLead: boolean;
            carrier: Readonly<{
                player: number;
                cell: number;
                distance: number;
                horizon: number | null;
                deadline: boolean | null;
                immediateGeometry: boolean;
                bestConditionalScoreRoute: number | null;
                coverage: "unavailable" | "partial" | "searched";
                pressure: number;
            }> | null;
            receivers: readonly Readonly<{
                deadline: Readonly<{
                    horizon: number | null;
                    urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
                }>;
                passRange: import("../../match/pass.js").PassRange | null;
                marking: number;
                conditional: true;
                player: number;
                cell: number;
                distance: number;
                reach: number;
                advanced: boolean;
                scoringReach: boolean;
                marked: boolean;
            }>[];
            lanes: readonly Readonly<{
                critical: boolean;
                defenders: readonly number[] | null;
                cell: number;
                distance: number;
                coverage: number;
                occupiedByDefender: boolean;
                occupiedByOpponent: boolean;
            }>[];
            coverage: "unavailable" | "partial" | "searched";
            urgent: boolean;
            conditional: true;
        }>;
        phase: "recover" | "defend";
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
            offensiveBranches: number;
        }>;
        requiresReplan: true;
    }>;
    fallbackUsed: boolean;
    projectionEvents: Readonly<{
        "block-reroll"?: number;
        "block-selected"?: number;
        "block-truncated"?: number;
        "block-fallback"?: number;
        "continuation-budget"?: number;
        "continuation-unavailable"?: number;
        "continuation-declined"?: number;
        "continuation-selected"?: number;
    }>;
    budget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }> | null;
};
export declare function experimentalStep(d: Drive, match: MatchContext, state: ExperimentalState, limits: ExperimentalLimits, parent?: ComputationBudget, wallets?: IndividualBudgetPool): {
    execution: null;
    status: "unsupported";
    action: null;
    state: Readonly<{
        driveId: string;
        memory: OffensiveMemory | null;
        plans: readonly PlanProgress[];
    }>;
    detail: null;
    fallbackUsed?: never;
    projectionEvents?: never;
    budget?: never;
} | {
    execution: null;
    status: "selected" | "defer";
    action: import("./macro-actions.js").MoveMacro | null;
    state: Readonly<{
        memory: Readonly<{
            intent?: import("./offensive-context.js").OffensiveIntent;
            intentTurn?: number;
            last: import("./offensive-context.js").OffensiveObservation;
            bestDistance: number;
            bestRouteDistance: number | null;
            bestScoreRoute: number | null;
            stagnantTurns: number;
            observedTurns: number;
            turnImproved: boolean;
        }> | null;
        driveId: string;
        plans: readonly PlanProgress[];
    }>;
    detail: null;
    fallbackUsed: boolean;
    projectionEvents: Readonly<{}>;
    budget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }>;
} | {
    execution: null;
    status: "selected" | "defer";
    action: MacroAction | null;
    state: Readonly<{
        memory: Readonly<{
            intent?: import("./offensive-context.js").OffensiveIntent;
            intentTurn?: number;
            last: import("./offensive-context.js").OffensiveObservation;
            bestDistance: number;
            bestRouteDistance: number | null;
            bestScoreRoute: number | null;
            stagnantTurns: number;
            observedTurns: number;
            turnImproved: boolean;
        }> | null;
        driveId: string;
        plans: readonly PlanProgress[];
    }>;
    detail: Readonly<{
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
    }> | Readonly<{
        status: "offensive-transition" | "not-defensive";
        action: null;
        context: Readonly<{
            normal: boolean;
            possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            side: import("../../index.js").Side;
            enemy: 0 | 1;
            half: number | null;
            scoreMargin: number | null;
            opponentTurnsRemaining: number | null;
            protectLead: boolean;
            carrier: Readonly<{
                player: number;
                cell: number;
                distance: number;
                horizon: number | null;
                deadline: boolean | null;
                immediateGeometry: boolean;
                bestConditionalScoreRoute: number | null;
                coverage: "unavailable" | "partial" | "searched";
                pressure: number;
            }> | null;
            receivers: readonly Readonly<{
                deadline: Readonly<{
                    horizon: number | null;
                    urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
                }>;
                passRange: import("../../match/pass.js").PassRange | null;
                marking: number;
                conditional: true;
                player: number;
                cell: number;
                distance: number;
                reach: number;
                advanced: boolean;
                scoringReach: boolean;
                marked: boolean;
            }>[];
            lanes: readonly Readonly<{
                critical: boolean;
                defenders: readonly number[] | null;
                cell: number;
                distance: number;
                coverage: number;
                occupiedByDefender: boolean;
                occupiedByOpponent: boolean;
            }>[];
            coverage: "unavailable" | "partial" | "searched";
            urgent: boolean;
            conditional: true;
        }>;
        phase: "unresolved" | "offense";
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
            normal: boolean;
            possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            side: import("../../index.js").Side;
            enemy: 0 | 1;
            half: number | null;
            scoreMargin: number | null;
            opponentTurnsRemaining: number | null;
            protectLead: boolean;
            carrier: Readonly<{
                player: number;
                cell: number;
                distance: number;
                horizon: number | null;
                deadline: boolean | null;
                immediateGeometry: boolean;
                bestConditionalScoreRoute: number | null;
                coverage: "unavailable" | "partial" | "searched";
                pressure: number;
            }> | null;
            receivers: readonly Readonly<{
                deadline: Readonly<{
                    horizon: number | null;
                    urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
                }>;
                passRange: import("../../match/pass.js").PassRange | null;
                marking: number;
                conditional: true;
                player: number;
                cell: number;
                distance: number;
                reach: number;
                advanced: boolean;
                scoringReach: boolean;
                marked: boolean;
            }>[];
            lanes: readonly Readonly<{
                critical: boolean;
                defenders: readonly number[] | null;
                cell: number;
                distance: number;
                coverage: number;
                occupiedByDefender: boolean;
                occupiedByOpponent: boolean;
            }>[];
            coverage: "unavailable" | "partial" | "searched";
            urgent: boolean;
            conditional: true;
        }>;
        phase: "recover" | "defend";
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
            offensiveBranches: number;
        }>;
        requiresReplan: true;
    }>;
    fallbackUsed: boolean;
    projectionEvents: Readonly<{
        "block-reroll"?: number;
        "block-selected"?: number;
        "block-truncated"?: number;
        "block-fallback"?: number;
        "continuation-budget"?: number;
        "continuation-unavailable"?: number;
        "continuation-declined"?: number;
        "continuation-selected"?: number;
    }>;
    budget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }> | null;
} | {
    execution: Readonly<{
        reason: "completed" | "invalidated" | "blocked" | "turnover" | "score" | "phase-change";
        steps: number;
    }>;
    combatCap: {
        paths: number;
        checks: number;
        candidates: number;
    } | undefined;
    executionEvents: Readonly<{
        "block-reroll"?: number;
        "block-selected"?: number;
        "block-truncated"?: number;
        "block-fallback"?: number;
        "continuation-budget"?: number;
        "continuation-unavailable"?: number;
        "continuation-declined"?: number;
        "continuation-selected"?: number;
    }>;
    executionBudget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }> | null;
    status: "selected";
    action: MacroAction;
    state: Readonly<{
        driveId: string;
        memory: OffensiveMemory | null;
        plans: readonly PlanProgress[];
    }>;
    detail: null;
    fallbackUsed?: never;
    projectionEvents?: never;
    budget?: never;
} | {
    execution: Readonly<{
        reason: "completed" | "invalidated" | "blocked" | "turnover" | "score" | "phase-change";
        steps: number;
    }>;
    combatCap: {
        paths: number;
        checks: number;
        candidates: number;
    } | undefined;
    executionEvents: Readonly<{
        "block-reroll"?: number;
        "block-selected"?: number;
        "block-truncated"?: number;
        "block-fallback"?: number;
        "continuation-budget"?: number;
        "continuation-unavailable"?: number;
        "continuation-declined"?: number;
        "continuation-selected"?: number;
    }>;
    executionBudget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }> | null;
    status: "selected" | "defer";
    action: import("./macro-actions.js").MoveMacro | null;
    state: Readonly<{
        memory: Readonly<{
            intent?: import("./offensive-context.js").OffensiveIntent;
            intentTurn?: number;
            last: import("./offensive-context.js").OffensiveObservation;
            bestDistance: number;
            bestRouteDistance: number | null;
            bestScoreRoute: number | null;
            stagnantTurns: number;
            observedTurns: number;
            turnImproved: boolean;
        }> | null;
        driveId: string;
        plans: readonly PlanProgress[];
    }>;
    detail: null;
    fallbackUsed: boolean;
    projectionEvents: Readonly<{}>;
    budget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }>;
} | {
    execution: Readonly<{
        reason: "completed" | "invalidated" | "blocked" | "turnover" | "score" | "phase-change";
        steps: number;
    }>;
    combatCap: {
        paths: number;
        checks: number;
        candidates: number;
    } | undefined;
    executionEvents: Readonly<{
        "block-reroll"?: number;
        "block-selected"?: number;
        "block-truncated"?: number;
        "block-fallback"?: number;
        "continuation-budget"?: number;
        "continuation-unavailable"?: number;
        "continuation-declined"?: number;
        "continuation-selected"?: number;
    }>;
    executionBudget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }> | null;
    status: "selected" | "defer";
    action: MacroAction | null;
    state: Readonly<{
        memory: Readonly<{
            intent?: import("./offensive-context.js").OffensiveIntent;
            intentTurn?: number;
            last: import("./offensive-context.js").OffensiveObservation;
            bestDistance: number;
            bestRouteDistance: number | null;
            bestScoreRoute: number | null;
            stagnantTurns: number;
            observedTurns: number;
            turnImproved: boolean;
        }> | null;
        driveId: string;
        plans: readonly PlanProgress[];
    }>;
    detail: Readonly<{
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
    }> | Readonly<{
        status: "offensive-transition" | "not-defensive";
        action: null;
        context: Readonly<{
            normal: boolean;
            possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            side: import("../../index.js").Side;
            enemy: 0 | 1;
            half: number | null;
            scoreMargin: number | null;
            opponentTurnsRemaining: number | null;
            protectLead: boolean;
            carrier: Readonly<{
                player: number;
                cell: number;
                distance: number;
                horizon: number | null;
                deadline: boolean | null;
                immediateGeometry: boolean;
                bestConditionalScoreRoute: number | null;
                coverage: "unavailable" | "partial" | "searched";
                pressure: number;
            }> | null;
            receivers: readonly Readonly<{
                deadline: Readonly<{
                    horizon: number | null;
                    urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
                }>;
                passRange: import("../../match/pass.js").PassRange | null;
                marking: number;
                conditional: true;
                player: number;
                cell: number;
                distance: number;
                reach: number;
                advanced: boolean;
                scoringReach: boolean;
                marked: boolean;
            }>[];
            lanes: readonly Readonly<{
                critical: boolean;
                defenders: readonly number[] | null;
                cell: number;
                distance: number;
                coverage: number;
                occupiedByDefender: boolean;
                occupiedByOpponent: boolean;
            }>[];
            coverage: "unavailable" | "partial" | "searched";
            urgent: boolean;
            conditional: true;
        }>;
        phase: "unresolved" | "offense";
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
            normal: boolean;
            possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
            side: import("../../index.js").Side;
            enemy: 0 | 1;
            half: number | null;
            scoreMargin: number | null;
            opponentTurnsRemaining: number | null;
            protectLead: boolean;
            carrier: Readonly<{
                player: number;
                cell: number;
                distance: number;
                horizon: number | null;
                deadline: boolean | null;
                immediateGeometry: boolean;
                bestConditionalScoreRoute: number | null;
                coverage: "unavailable" | "partial" | "searched";
                pressure: number;
            }> | null;
            receivers: readonly Readonly<{
                deadline: Readonly<{
                    horizon: number | null;
                    urgency: "unknown" | "immediate" | "within-half" | "beyond-horizon" | "expired";
                }>;
                passRange: import("../../match/pass.js").PassRange | null;
                marking: number;
                conditional: true;
                player: number;
                cell: number;
                distance: number;
                reach: number;
                advanced: boolean;
                scoringReach: boolean;
                marked: boolean;
            }>[];
            lanes: readonly Readonly<{
                critical: boolean;
                defenders: readonly number[] | null;
                cell: number;
                distance: number;
                coverage: number;
                occupiedByDefender: boolean;
                occupiedByOpponent: boolean;
            }>[];
            coverage: "unavailable" | "partial" | "searched";
            urgent: boolean;
            conditional: true;
        }>;
        phase: "recover" | "defend";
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
            offensiveBranches: number;
        }>;
        requiresReplan: true;
    }>;
    fallbackUsed: boolean;
    projectionEvents: Readonly<{
        "block-reroll"?: number;
        "block-selected"?: number;
        "block-truncated"?: number;
        "block-fallback"?: number;
        "continuation-budget"?: number;
        "continuation-unavailable"?: number;
        "continuation-declined"?: number;
        "continuation-selected"?: number;
    }>;
    budget: Readonly<{
        limits: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        used: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        reserved: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        remaining: Readonly<Record<"candidates" | "paths" | "checks" | "replays" | "draws" | "nodes" | "states" | "cacheEntries", number>>;
        denied: Readonly<{
            candidates: number;
            paths: number;
            checks: number;
            replays: number;
            draws: number;
            nodes: number;
            states: number;
            cacheEntries: number;
        }>;
        closed: boolean;
    }> | null;
};
