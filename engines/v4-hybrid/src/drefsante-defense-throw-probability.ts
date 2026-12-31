/**
 * Native conditional throw-team-mate probability, not an ordinary pass roll.
 * The caller must supply independently computed legal range, activation and the
 * THROW_TEAM_MATE modifier. This is not a landing/collision probability.
 */
export function nativeTeammateThrowProbability(allowed:boolean,activation:number,modifier:number,alwaysHungry:boolean):number {
 if(!allowed)return 0;
 const hunger=alwaysHungry?5/6:1;
 return modifier<0?activation*(1-Math.min(1,(1-modifier)/6))*hunger:activation*5/6*hunger;
}
