import {compareNativeCarrierSquares,type NativeCarrierSquare} from "./drefsante-carrier-comparator.js";
import {carrierProgressionBaseline} from "./drefsante-tactical-context.js";

export type NativeCarrierThreat=Readonly<{
 safeTouchdownAccessible:boolean; inOpposingTackleZone:boolean;
 blockProbability:number; nextOpposingCarrierBlockProbability:number;
}>;
/** movePlayerWithBall offsets 406–517. Threat adjustment replaces baseline. */
export function nativeProgressionThreshold(t:NativeCarrierThreat):number{
 const baseline=carrierProgressionBaseline(t.safeTouchdownAccessible);
 if(t.inOpposingTackleZone&&t.blockProbability>=0.5&&
 t.nextOpposingCarrierBlockProbability<=1-t.blockProbability)return 1-t.blockProbability;
 return baseline;
}
/** Offsets 517–702: reverse stable sort, raw strict threshold, then
 * compare against current square. Native exits rather than trying another
 * candidate if the first fails either gate. */
export function selectNativeProgressionSquare<T extends NativeCarrierSquare>(
 candidates:readonly T[],current:NativeCarrierSquare,threat:NativeCarrierThreat,
 lastTeamToPlay:boolean,hasPriorAction:boolean
):T|undefined{
 if(lastTeamToPlay||hasPriorAction)return undefined;
 const minimum=nativeProgressionThreshold(threat);
 const first=[...candidates].sort((a,b)=>compareNativeCarrierSquares(b,a,minimum))[0];
 if(!first||first.probability<=minimum)return undefined;
 return compareNativeCarrierSquares(first,current,minimum)===1?first:undefined;
}
