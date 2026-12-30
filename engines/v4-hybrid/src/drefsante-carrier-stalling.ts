import {compareNativeCarrierSquares,type NativeCarrierSquare} from "./drefsante-carrier-comparator.js";
import {canConsiderCarrierStalling} from "./drefsante-tactical-context.js";
import type {TurnState} from "./activation.js";

/** D04 offsets 0–204. The caller supplies native isSafe and
 * isOfAllNeighboursAreSafe results, not geometric security substitutes.
 * Action construction, thrall preparation and path correction are separate. */
export type NativeStallingCandidate=NativeCarrierSquare&Readonly<{
 safeExecution:boolean; inTouchdown:boolean; allNeighboursSafe:boolean;
}>;
export function selectNativeStallingSquare<T extends NativeStallingCandidate>(
 t:TurnState,carrierMovement:number,activationCanFail:boolean,
 hasPriorAction:boolean,candidates:readonly T[]
):T|undefined{
 if(hasPriorAction||!canConsiderCarrierStalling(t,activationCanFail))return undefined;
 return candidates.filter(c=>c.distanceToScore<=carrierMovement&&c.safeExecution&&!c.inTouchdown&&c.allNeighboursSafe)
  .sort((a,b)=>compareNativeCarrierSquares(b,a,1))[0];
}
