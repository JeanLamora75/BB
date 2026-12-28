import { type BlockFace, type BlockPlan, type BlockOutcome } from '../../match/block.js';
import type { TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
import type { CombatMacro } from './combat-macros.js';
export declare function blockDistribution(plan: BlockPlan, aSkills: readonly number[], bSkills: readonly number[], attackerSide: 0 | 1): Readonly<{
    chooser: import("../../index.js").Side;
    attackerChooses: boolean;
    rolls: readonly {
        faces: readonly BlockFace[];
        probability: number;
    }[];
    outcomes: readonly Readonly<BlockOutcome>[];
    safeKnockdown: Readonly<{
        minimum: number;
        maximum: number;
        ifChooserFavors: number;
        ifChooserOpposes: number;
    }>;
    turnover: Readonly<{
        minimum: number;
        maximum: number;
        ifChooserFavors: number;
        ifChooserOpposes: number;
    }>;
    push: Readonly<{
        minimum: number;
        maximum: number;
        ifChooserFavors: number;
        ifChooserOpposes: number;
    }>;
    defenderDown: Readonly<{
        minimum: number;
        maximum: number;
        ifChooserFavors: number;
        ifChooserOpposes: number;
    }>;
}>;
export declare function combatSupportAlternatives(view: TacticalView, actions: readonly MacroAction[], combat: readonly CombatMacro[], limit?: number): Readonly<{
    entries: readonly {
        attack: CombatMacro;
        support: MoveMacro | null;
        plan: BlockPlan;
        distribution: ReturnType<typeof blockDistribution>;
        supportSuccess: number | null;
        pathProbabilityRecomputed: false;
    }[];
    diagnostics: Readonly<{
        checks: number;
        truncated: boolean;
        coverage: "supplied-actions-only";
    }>;
}>;
