import { type TacticalView } from '../paths.js';
import type { TransferMacro } from './transfer-macros.js';
export declare function receiverHorizon(distance: number, allowance: number, availableNow: boolean): {
    futureTurns: number | null;
    canReachNow: boolean;
};
export declare function offensiveTransfers(view: TacticalView, actions: readonly TransferMacro[], limit?: number): Readonly<{
    intents: readonly Readonly<{
        futureTurnsAvailable: number | null;
        receiverZones: number;
        movementSuccess: number;
        passThreshold: number | null;
        interceptors: readonly number[];
        conditional: true;
        futureTurns: number | null;
        canReachNow: boolean;
        action: TransferMacro;
        roles: readonly string[];
        availableNow: boolean;
        receiverDistance: number;
        senderDistance: number;
        groundHorizon: number | null;
    }>[];
    diagnostics: Readonly<{
        rejected: number;
        omitted: number;
        searchTruncated: boolean;
        coverage: "supplied-actions-only";
        calibrated: false;
    }>;
}>;
