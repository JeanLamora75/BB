import {type MatchState,type Player,type Position,onPitch} from "./state.js";
import {luglPassBand} from "./lugl-actions.js";
import {tackleZones,distance} from "./move-checks.js";
import {transferHas,disturbingPresence} from "./receiver-transfer-skills.js";
import {bombPassModifier} from "./drefsante-special-modifiers.js";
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

/** Native TTM is only Quick/Short; the regular pass modifiers apply minus
 * one. Disturbing Presence reads the actual player square; tackling zones
 * read the hypothetical throw origin, as in the native strategy. */
export function nativeTeammateThrowContext(s:MatchState,p:Player,origin:Position,target:Position,weather:{sunny?:boolean}={}){
 const b=luglPassBand(origin,target);
 if(!p.position||!onPitch(s,origin)||!onPitch(s,target)||distance(origin,target)===0||b===undefined||b>1)
  return {band:"NONE" as const,modifier:0};
 const zones=transferHas(p,"NervesOfSteel")?0:tackleZones(s,p.side,origin);
 const modifier=bombPassModifier(b,zones,disturbingPresence(s,p.side,p.position),!!weather.sunny,transferHas(p,"Accurate"),transferHas(p,"StrongArm"),transferHas(p,"ExtraArms"),transferHas(p,"Stunty"))-1;
 return {band:b===0?"QUICK" as const:"SHORT" as const,modifier};
}

/** Native strategy uses combat=false, throw=true, distinct from the physical
 * Wild Animal roll. A started activation has no new activation probability. */
export function nativeTeammateThrowActivation(s:MatchState,p:Player,started=false):number {
 if(started)return 1;
 let probability=1;
 if(transferHas(p,"BoneHead"))probability*=5/6;
 if(transferHas(p,"ReallyStupid")){
  const support=!!p.position&&s.players.some(q=>q.id!==p.id&&q.side===p.side&&q.position&&q.posture==="standing"&&!transferHas(q,"ReallyStupid")&&distance(p.position!,q.position)===1);
  probability*=(support?5:3)/6;
 }
 if(transferHas(p,"TakeRoot"))probability*=5/6;
 if(transferHas(p,"WildAnimal"))probability*=5/6;
 if(p.posture!=="standing"&&p.ma<3)probability*=.5;
 return probability;
}
