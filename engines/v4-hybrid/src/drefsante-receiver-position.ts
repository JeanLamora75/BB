/** Native ReceiversPositionAnalyzer's pairwise predicate is deliberately
 * asymmetric. Do not replace it by a lexicographic sort: a later condition
 * can accept a challenger even when the reverse comparison also succeeds.
 * Geometric and roster metrics are supplied explicitly so the ordering can
 * be qualified independently of their construction. */
export type NativeReceiverSquare=Readonly<{
 actorId:string;turnsToTD:number;gfiToTD:number;completed:boolean;prone:boolean;
 contacts:number;contactTurns:number;contactGfi:number;
 distanceToTD:number;movement:number;initialMovement:number;
 actorDistanceFromBall:number;actorDistanceFromTD:number;
 twoSquaresFromBoard:boolean;rowDistanceFromBall:number;friendsOnRow:number;
}>;
export type NativeReceiverPair=Readonly<{
 /** Both border checks use the challenger, not the incumbent. */
 challengerBorder:boolean;incumbentBorderForChallenger:boolean;
 /** ReceiverComparator.compare(challenger, incumbent): positive prefers challenger. */
 receiverPreference:number;remainingTurns:number;
}>;
export function isBetterNativeReceiverPosition(c:NativeReceiverSquare,b:NativeReceiverSquare|undefined,p:NativeReceiverPair):boolean{
 if(!b)return true;
 const ct=c.turnsToTD,bt=b.turnsToTD,cg=c.gfiToTD,bg=b.gfiToTD,last=p.remainingTurns-1;
 if(ct!==bt&&ct!==0&&bt!==0&&(c.actorId!==b.actorId||Math.max(ct,bt)>last))return ct<bt;
 if(ct===bt&&cg!==bg&&ct===last)return cg<bg;
 if(ct===bt&&cg===bg){
  if(b.completed&&!c.completed&&!c.prone)return false;
  if(!b.completed&&c.completed&&!b.prone)return true;
 }
 if((c.contacts===0)!==(b.contacts===0))return c.contacts===0;
 const dangerC=p.challengerBorder&&c.contactTurns<=1,dangerB=p.incumbentBorderForChallenger&&b.contactTurns<=1;
 if(dangerC!==dangerB)return !dangerC;
 if(p.receiverPreference!==0)return p.receiverPreference>0;
 // The first zone comparison uses the challenger's movement for both squares.
 const cZone=c.distanceToTD<=c.movement,bZone=b.distanceToTD<=c.movement;
 if(cZone!==bZone)return cZone;
 if(cZone&&b.distanceToTD<=b.movement){
  const cReserve=c.distanceToTD===Math.max(2,c.initialMovement-2);
  const bReserve=b.distanceToTD===Math.max(2,b.initialMovement-2);
  if(cReserve!==bReserve)return cReserve;
 }else if(c.distanceToTD!==b.distanceToTD)return c.distanceToTD<b.distanceToTD;
 if(b.contactTurns===1&&c.contactTurns>1)return true;
 if(b.contactTurns>1&&c.contactTurns===1)return false;
 if(b.contactTurns===1&&c.contactTurns===1&&b.contactGfi!==c.contactGfi)return c.contactGfi>b.contactGfi;
 if(cg!==bg&&ct===bt)return cg<bg;
 // Neither of the next two native improvements is a symmetric rejection.
 if(c.actorDistanceFromBall>b.actorDistanceFromBall)return true;
 if(c.actorDistanceFromTD<b.actorDistanceFromTD)return true;
 if(c.twoSquaresFromBoard!==b.twoSquaresFromBoard)return c.twoSquaresFromBoard;
 if(c.rowDistanceFromBall<b.rowDistanceFromBall)return true;
 return c.friendsOnRow<b.friendsOnRow;
}
/** Native scan: a candidate may replace the incumbent only when the two
 * independent probability gates and the pairwise position predicate pass. */
export type NativeReceiverReachCandidate=Readonly<{squareId:number;metrics:NativeReceiverSquare;probability:number;canScoreAfterMove:boolean}>;
export function chooseNativeReceiverPosition(current:NativeReceiverReachCandidate,candidates:readonly NativeReceiverReachCandidate[],threshold:number,currentInOppositeZone:boolean,pair:(c:NativeReceiverSquare,b:NativeReceiverSquare)=>NativeReceiverPair):Readonly<{best:NativeReceiverReachCandidate;improved:boolean}>{
 let best=current,bestProbability=current.metrics.completed?1:0,improved=false;
 const minimum=currentInOppositeZone?threshold:.999;
 for(const c of candidates){
  if(!c.canScoreAfterMove||c.squareId===best.squareId||c.probability<minimum||c.probability<bestProbability)continue;
  if(!isBetterNativeReceiverPosition(c.metrics,best.metrics,pair(c.metrics,best.metrics)))continue;
  best=c;bestProbability=c.probability;improved=true;
 }
 return {best,improved};
}
