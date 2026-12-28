import type { Drive } from '../../match/drive.js';
import { SearchBudget } from '../paths.js';
export declare function playExperimentalBonus(d: Drive, budget: SearchBudget): {
    actions: number;
    blitzes: number;
    combatChecks: number;
    used: number;
    reason: "turnover" | "budget" | "limit" | "no-target" | "no-action" | "transition";
    bonusEnded: boolean;
    landingActive: boolean;
};
