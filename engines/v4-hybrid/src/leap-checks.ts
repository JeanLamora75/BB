import {onPitch,hasNoHands,type MatchState,type Player,type Position} from "./state.js";
import {distance} from "./move-checks.js";
import {agilityTarget,rushCheck,pickupCheck,type Check} from "./dice.js";
import {tackleZones} from "./move-checks.js";

// Drefsante 0.8 Utilities.isCanUseLeap, getSquaresAvailableForLeap,
// lambda$25/$26; Parcours.sizeWithLeap; ProbabilitiesTool.assessTackleOrLeap
// offsets 183–207. Ordinary subset, without exceptional opposing skills.
export const LEAP_MOVEMENT_COST=2;
export function leapDestinations(match:MatchState,player:Player,from:Position,remaining:number,leapUsed:boolean):Position[]{
 if(!player.position||player.posture!=="standing"||!player.skills.includes("Leap")||leapUsed||remaining<LEAP_MOVEMENT_COST)return [];
 if(!onPitch(match,from))throw new Error("invalid leap origin");
 const result:Position[]=[];
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
  if(!dx&&!dy)continue;
  const to={x:from.x+dx,y:from.y+dy};
  if(!onPitch(match,to)||match.players.some(p=>p.position&&distance(p.position,to)===0))continue;
  result.push(to);
 }
 return result;
}
export function leapAgilityCheck(player:Player):Check{
 return {target:agilityTarget(player.ag),modifier:player.skills.includes("Very Long Legs")?1:0};
}
// Separate check kind: Dodge must never be spent on a Leap check.
// Execution, reroll projection and activation consumption are not wired yet.
export function prepareLeapChecks(match:MatchState,player:Player,from:Position,to:Position,spent:number,leapUsed:boolean,blizzard=false){
 const remaining=player.ma+(player.skills.includes("Sprint")?3:2)-spent;
 if(!Number.isSafeInteger(spent)||spent<0||!leapDestinations(match,player,from,remaining,leapUsed).some(p=>distance(p,to)===0))
  throw new Error("illegal leap");
 const checks:{kind:"rush"|"leap"|"pickup";check:Check;automaticFailure?:boolean}[]=[];
 for(let i=0;i<LEAP_MOVEMENT_COST;i++)if(spent+i>=player.ma)checks.push({kind:"rush",check:rushCheck(blizzard)});
 checks.push({kind:"leap",check:leapAgilityCheck(player)});
 if(match.ball.kind==="loose"&&distance(match.ball.position,to)===0)
  checks.push({kind:"pickup",check:pickupCheck(player.ag,tackleZones(match,player.side,to)),...(hasNoHands(player)?{automaticFailure:true}:{})});
 return {movementCost:LEAP_MOVEMENT_COST,leapUsed:true,checks};
}
