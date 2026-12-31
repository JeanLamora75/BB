import {test} from "node:test";
import assert from "node:assert/strict";
import {isBetterNativeReceiverPosition,chooseNativeReceiverPosition,type NativeReceiverSquare,type NativeReceiverPair} from "./drefsante-receiver-position.js";
const square=(u:Partial<NativeReceiverSquare>={}):NativeReceiverSquare=>({actorId:"a",turnsToTD:2,gfiToTD:0,completed:false,prone:false,contacts:0,contactTurns:2,contactGfi:0,distanceToTD:10,movement:6,initialMovement:6,actorDistanceFromBall:2,actorDistanceFromTD:15,twoSquaresFromBoard:true,rowDistanceFromBall:2,friendsOnRow:1,...u});
const pair=(u:Partial<NativeReceiverPair>={}):NativeReceiverPair=>({challengerBorder:false,incumbentBorderForChallenger:false,receiverPreference:0,remainingTurns:6,...u});
test("D07 receiver pairwise native priorities: score, contact, border, roster and scoring reserve",()=>{
 assert.equal(isBetterNativeReceiverPosition(square({actorId:"b",turnsToTD:1,contacts:1}),square(),pair()),true);
 assert.equal(isBetterNativeReceiverPosition(square({contacts:1}),square(),pair({receiverPreference:1})),false);
 assert.equal(isBetterNativeReceiverPosition(square({contactTurns:1}),square(),pair({challengerBorder:true})),false);
 assert.equal(isBetterNativeReceiverPosition(square({distanceToTD:4}),square({distanceToTD:2}),pair()),true);
 assert.equal(isBetterNativeReceiverPosition(square({distanceToTD:2}),square({distanceToTD:4}),pair()),false);
 assert.equal(isBetterNativeReceiverPosition(square({gfiToTD:1,turnsToTD:1}),square({turnsToTD:1}),pair({remainingTurns:2})),false);
});
test("D07 receiver order is asymmetric and scan preserves native probability gates",()=>{
 const a=square({actorDistanceFromBall:4,rowDistanceFromBall:3}),b=square({actorDistanceFromBall:2,rowDistanceFromBall:1});
 assert.equal(isBetterNativeReceiverPosition(a,b,pair()),true);
 assert.equal(isBetterNativeReceiverPosition(b,a,pair()),true);
 const current={squareId:10,metrics:square(),probability:1,canScoreAfterMove:true};
 const candidates=[{squareId:11,metrics:square({distanceToTD:9}),probability:.998,canScoreAfterMove:true},{squareId:12,metrics:square({distanceToTD:8}),probability:1,canScoreAfterMove:false}];
 assert.equal(chooseNativeReceiverPosition(current,candidates,.99,false,()=>pair()).improved,false);
 assert.equal(chooseNativeReceiverPosition(current,candidates,.99,true,()=>pair()).best.squareId,11);
 assert.equal(chooseNativeReceiverPosition({...current,metrics:square({completed:true})},candidates,.99,true,()=>pair()).improved,false);
});
