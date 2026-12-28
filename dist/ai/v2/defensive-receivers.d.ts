import { type TacticalView } from '../paths.js';
import { type MacroAction, type MoveMacro } from './macro-actions.js';
export declare function defensiveReceivers(view: TacticalView, actions: readonly MacroAction[], limit?: number): Readonly<{
    intents: readonly {
        action: MoveMacro;
        roles: readonly string[];
        changes: readonly {
            receiver: number;
            urgent: boolean;
            before: ReturnType<(v: TacticalView, r: {
                handoff: boolean;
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
            }) => {
                marks: number;
                interceptors: {
                    player: number;
                    threshold: number;
                    successWithoutReroll: number;
                }[];
                best: number;
            }>;
            after: ReturnType<(v: TacticalView, r: {
                handoff: boolean;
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
            }) => {
                marks: number;
                interceptors: {
                    player: number;
                    threshold: number;
                    successWithoutReroll: number;
                }[];
                best: number;
            }>;
            passRange: import("../../match/pass.js").PassRange | null;
            handoff: boolean;
        }[];
        lostLanes: readonly number[] | null;
        conditional: true;
    }[];
    diagnostics: Readonly<{
        checked: number;
        truncated: boolean;
        targets: number;
        chartQualified: false;
        coverage: "stationary-passer-only";
    }>;
}>;
