import type { TacticalView } from '../paths.js';
export declare function offensivePreferences(v: TacticalView): Readonly<{
    strategyId: string;
    preferredFlank: "left" | "right" | null;
    parameters: import("../tactics.js").TacticalParameters;
}> | null;
export declare function offensiveLanePreference(v: TacticalView, at: number): number;
export declare function offensivePositionPreference(v: TacticalView, at: number, exposure: number): number;
export declare function offensivePassPreference(v: TacticalView): number;
