import type { Drive } from '../../match/drive.js';
import type { TacticalView, MatchContext } from '../paths.js';
import { type MacroAction, type TerminalMacro } from './macro-actions.js';
import { type ExecutionResult } from './executor.js';
import { type CombatPolicy } from './combat-policy.js';
export declare function terminalValid(v: TacticalView, m: TerminalMacro, projected: boolean): boolean;
export declare function executeMacro(d: Drive, m: MacroAction, match?: MatchContext, policy?: CombatPolicy): ExecutionResult;
