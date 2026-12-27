/** TAC02: immutable decision preferences; never changes regulatory probabilities. */
export const TACTICAL_PARAMETERS=['aggression','risk','width','depth','protection','passing','pressure','marking','tempo','cohesion'] as const;
export type TacticalParameter=typeof TACTICAL_PARAMETERS[number];
export type TacticalParameters=Readonly<Record<Exclude<TacticalParameter,'passing'>,number>&{passing:number|null}>;
export type TacticalContext=Readonly<{strategyId:string;preferredFlank:'left'|'right'|null;parameters:TacticalParameters}>;
export const TACTICAL_EVALUATION_VERSION='tac02-v1';
const ids=['off_balanced','off_axial','off_left','off_right','off_spread','def_wall','def_boat','def_anchor','def_chevron','def_deep'];
export function coefficient(value:number|null):number{
 if(value===null)return 1;
 if(!Number.isInteger(value)||value<0||value>100)throw Error('Paramètre tactique invalide');
 return .5+value/100;
}
export function createTacticalContext(input:TacticalContext):TacticalContext{
 if(!ids.includes(input.strategyId))throw Error('Stratégie tactique invalide');
 const flank=input.strategyId==='off_left'?'left':input.strategyId==='off_right'?'right':null;
 if(input.preferredFlank!==flank)throw Error('Couloir tactique invalide');
 for(const key of TACTICAL_PARAMETERS){
  const value=input.parameters[key];
  if((value===null)!==(key==='passing'&&input.strategyId.startsWith('def_')))throw Error('Paramètre tactique invalide');
  coefficient(value);
 }
 return Object.freeze({strategyId:input.strategyId,preferredFlank:flank,parameters:Object.freeze({...input.parameters})});
}
export function tacticalCoefficient(context:TacticalContext|undefined,key:TacticalParameter):number{
 return context?coefficient(context.parameters[key]):1;
}
/** Higher risk tolerance reduces the cost of a possible turnover. */
export function turnoverCoefficient(context:TacticalContext|undefined):number{
 return context?2-tacticalCoefficient(context,'risk'):1;
}
