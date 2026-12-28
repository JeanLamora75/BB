import { type Side } from '../../index.js';
import { type TacticalView } from '../paths.js';
import { type MacroAction } from './macro-actions.js';
export type ResourceStocks = Readonly<{
    rerolls?: readonly [number, number];
    bribes?: readonly [number, number];
}>;
export type CombatObjective = 'score' | 'recover' | 'attack-carrier' | 'protect-carrier' | 'open-lane' | 'cover-receiver' | 'attrition' | 'reposition' | 'transfer' | 'end-turn';
export declare function combatContext(view: TacticalView, stocks?: ResourceStocks): Readonly<{
    phase: import("./macro-actions.js").MacroContext;
    side: Side;
    enemy: Side;
    half: number | null;
    margin: number | null;
    turnsRemaining: number | null;
    opponentTurnsRemaining: number | null;
    possession: "loose" | "airborne" | "touchback" | "own" | "unknown" | "opponent";
    holder: number | null;
    ballCell: number | null;
    eligible: number | null;
    numericalBalance: number;
    lastTurn: boolean | null;
    resources: Readonly<{
        rerollStock: number | null;
        opponentRerollStock: number | null;
        opponentBribes: number | null;
        blitz: boolean;
        pass: boolean;
        handoff: boolean;
        foul: boolean;
        teamReroll: boolean;
        bribes: number | null;
    }>;
}>;
export declare function combatObjectives(view: TacticalView, action: MacroAction): readonly CombatObjective[];
