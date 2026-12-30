/** Native compareHelper, bytecode offsets 0–980. Positive means preferred.
 * Inputs are native tactical metrics, not heuristic scores. */
export type NativeCarrierSquare = Readonly<{
 probability:number; nextBorderReachable:boolean; contacts:number;
 canScoreBeforeEnd:boolean; turnsToScore:number; gfiToScore:number;
 distanceToScore:number; safe:boolean; unreachableWithoutRisk:boolean;
 usedStandingCorners:number; standingCorners:number; friendlyNeighbours:number;
 opponentDistance:number; opponentsWithinTwo:number;
 opponentDistanceIncludingStunned:number; absoluteOpponentDistanceIncludingStunned:number;
}>;
const cmp=(a:number,b:number):number=>a>b?1:a<b?-1:0;
const rounded=(p:number)=>Math.round(p*10000)/10000;
export function compareNativeCarrierSquares(a:NativeCarrierSquare,b:NativeCarrierSquare,minimum:number):number{
 const p=rounded(a.probability),q=rounded(b.probability);
 if(p<minimum&&q<minimum)return 0;
 if(p<minimum)return -1;
 if(q<minimum)return 1;
 let c=cmp(Number(b.nextBorderReachable),Number(a.nextBorderReachable))||cmp(b.contacts,a.contacts);
 if(c)return c;
 if(a.canScoreBeforeEnd&&b.canScoreBeforeEnd){
  if(Math.abs(p-q)>1e-13)return cmp(p,q);
  c=cmp(b.turnsToScore,a.turnsToScore)||cmp(b.gfiToScore,a.gfiToScore);
  if(c)return c;
 }else if(a.canScoreBeforeEnd!==b.canScoreBeforeEnd)return a.canScoreBeforeEnd?1:-1;
 if(Math.abs(p-q)>1e-13)return cmp(p,q);
 if(a.canScoreBeforeEnd||b.canScoreBeforeEnd){
  c=cmp(b.distanceToScore,a.distanceToScore);
  if(c)return c;
 }
 if(!a.safe&&!b.safe){
  if(!a.unreachableWithoutRisk&&!b.unreachableWithoutRisk){
   c=cmp(a.usedStandingCorners,b.usedStandingCorners)||cmp(a.standingCorners,b.standingCorners)
    ||cmp(a.friendlyNeighbours,b.friendlyNeighbours)||cmp(a.opponentDistance,b.opponentDistance)
    ||cmp(b.opponentsWithinTwo,a.opponentsWithinTwo);
  }else c=cmp(Number(a.unreachableWithoutRisk),Number(b.unreachableWithoutRisk));
 }else c=cmp(Number(a.safe),Number(b.safe));
 if(c)return c;
 return cmp(b.distanceToScore,a.distanceToScore)
  ||cmp(a.opponentDistanceIncludingStunned,b.opponentDistanceIncludingStunned)
  ||cmp(a.absoluteOpponentDistanceIncludingStunned,b.absoluteOpponentDistanceIncludingStunned);
}
