export type NativeProbabilityCheck=Readonly<{value:number;hasSkillReroll:boolean}>;
/** EvaluateMoveOneSquareParameter.calculateProbability, bytecode 0–208.
 * Deliberately preserves the native shared skill-use accumulator,
 * rather than substituting an exact independent-reroll probability model.
 */
export function nativePathProbability(checks:readonly NativeProbabilityCheck[],pro=false){
 let probability=1,skillUsed=0,proUsed=0;
 for(const {value,hasSkillReroll} of checks){
  const failure=1-value;
  const proAttempt=pro?(1-proUsed)*(hasSkillReroll?skillUsed:1)*failure:0;
  const skillAttempt=hasSkillReroll?(1-skillUsed)*failure:0;
  const skillSuccess=skillAttempt*value;
  skillUsed+=skillSuccess;
  const proSuccess=proAttempt*0.5*value;
  proUsed+=proSuccess;
  probability*=value+skillSuccess+proSuccess;
 }
 return {probability,skillUsed,proUsed};
}
