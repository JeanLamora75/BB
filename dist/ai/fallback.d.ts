import { type TacticalView } from './paths.js';
import type { Decision } from './policy-a.js';
export declare const FALLBACK_CONFIG: Readonly<{
    version: "fallback-v1";
    perPlayer: 16;
    maxPlayers: 16;
    maxDecisions: 32;
    maxExpanded: 8192;
}>;
export type FallbackReport = {
    decision: Decision;
    expanded: number;
    examined: readonly number[];
};
export declare function fallback(v: TacticalView, objectiveOnly?: boolean): FallbackReport;
