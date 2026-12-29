import type {NativeProbabilityCheck} from "./drefsante-path-probability.js";
export type NativeMovementProbabilityStep=Readonly<{dodgeOrLeap:number;leap:boolean;canUseSkillReroll:boolean;avoidTentacles:number;skipAgility?:boolean;gfi?:number}>;
/** EvaluateMoveOneSquareParameter.addDodgeOrLeap/addTentacle/addGfi.
 * GFI is already aggregated by the caller when native evaluation requires it.
 */
export function nativeMovementProbabilityChecks(steps:readonly NativeMovementProbabilityStep[],skills:{dodge:boolean;sureFeet:boolean}):NativeProbabilityCheck[]{
 const checks:NativeProbabilityCheck[]=[];
 for(const step of steps){
  if(!step.skipAgility){
   if(step.avoidTentacles<1)checks.push({value:step.avoidTentacles,hasSkillReroll:false});
   checks.push({value:step.dodgeOrLeap,hasSkillReroll:step.leap?step.canUseSkillReroll:step.canUseSkillReroll&&skills.dodge});
  }
  if(step.gfi!==undefined)checks.push({value:step.gfi,hasSkillReroll:skills.sureFeet});
 }
 return checks;
}
