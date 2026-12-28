import { type TacticalView } from '../paths.js';
import { TacticalSnapshotSession } from './tactical-snapshot.js';
import { buildMacroPool } from './macro-pool.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
import type { ComputationBudget } from './computation-budget.js';
export declare function fallbackPressureRelief(success: number, progress: number, originZones: number, destinationZones: number, protectors: number): number;
export declare function tacticalFallback(view: TacticalView, scope: ComputationBudget, bribes?: readonly [number, number]): MacroAction | null;
export declare function directFallbackMovement(view: TacticalView, scope: ComputationBudget): MoveMacro | null;
export declare function rankFallbackActions(view: TacticalView, scope: ComputationBudget, snapshot: ReturnType<TacticalSnapshotSession['snapshot']>, actions: ReturnType<typeof buildMacroPool>['actions']): MacroAction | null;
