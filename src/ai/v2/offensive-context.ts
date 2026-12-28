import {type Side} from '../../index.js';
import type {TacticalView} from '../paths.js';
import {sportingFeatures} from './sporting-features.js';
import {scoringPotential} from './scoring-potential.js';
import type {TacticalSnapshotSession} from './tactical-snapshot.js';

type Snapshot=ReturnType<TacticalSnapshotSession['snapshot']>;
export type OffensiveObservation=Readonly<{driveId:string;side:Side;half:number;turn:number;distance:number;routeDistance:number|null;scoreRoute:number|null}>;
export type OffensiveIntent='advance'|'protect'|'open-lane'|'transfer'|'flank';
export type OffensiveMemory=Readonly<{intent?:OffensiveIntent;intentTurn?:number;last:OffensiveObservation;bestDistance:number;bestRouteDistance:number|null;bestScoreRoute:number|null;stagnantTurns:number;observedTurns:number;turnImproved:boolean}>;
export function offensiveContext(view:TacticalView,driveId:string,snapshot:Snapshot|null=null){
 if(!driveId)throw new Error('Drive identity required');
 const f=sportingFeatures(view,snapshot),t=f.teams[view.side];
 const s=scoringPotential(view,snapshot).teams[view.side];
 const observation:OffensiveObservation|null=view.match&&t.possession==='own'&&t.ballDistanceToGoal!==null&&!view.closed&&view.scorer===null&&!view.bonus&&!view.landing&&!view.blocked&&!view.turnover&&view.activation===null?
 Object.freeze({driveId,side:view.side,half:view.match.half,turn:view.match.turns[view.side],distance:t.ballDistanceToGoal,routeDistance:s.coverage==='searched'?s.bestRemainingDistance:null,scoreRoute:s.coverage==='searched'?s.bestScoreRoute:null}):null;
 return Object.freeze({observation,possession:t.possession,turnsRemaining:t.turnsRemaining,carrierHorizon:s.carrierHorizon,withinRemainingTurns:s.withinRemainingTurns,coverage:s.coverage,urgent:t.turnsRemaining!==null&&(t.turnsRemaining<=2||s.withinRemainingTurns===false)});
}
// Call only on real, settled observations. Null explicitly resets possession history.
export function observeOffense(previous:OffensiveMemory|null,o:OffensiveObservation|null):OffensiveMemory|null{
 if(!o)return null;
 if(!previous||previous.last.driveId!==o.driveId||previous.last.side!==o.side||previous.last.half!==o.half)
  return Object.freeze({last:o,bestDistance:o.distance,bestRouteDistance:o.routeDistance,bestScoreRoute:o.scoreRoute,stagnantTurns:0,observedTurns:1,turnImproved:false});
 if(o.turn<previous.last.turn)throw new Error('Out of order offensive observation');
 const newTurn=o.turn>previous.last.turn;
 // Missing turns are not evidence of stagnation.
 const consecutive=o.turn===previous.last.turn+1;
 const progress=o.distance<previous.bestDistance;
 const routeImproved=o.routeDistance!==null&&previous.bestRouteDistance!==null&&o.routeDistance<previous.bestRouteDistance;
 const scoreImproved=o.scoreRoute!==null&&previous.bestScoreRoute!==null&&o.scoreRoute>previous.bestScoreRoute+1e-9;
 const improved=progress||routeImproved||scoreImproved;
 const minKnown=(a:number|null,b:number|null)=>a===null?b:b===null?a:Math.min(a,b);
 const maxKnown=(a:number|null,b:number|null)=>a===null?b:b===null?a:Math.max(a,b);
 return Object.freeze({intent:previous.intentTurn!==undefined&&o.turn-previous.intentTurn<=1?previous.intent:undefined,intentTurn:previous.intentTurn!==undefined&&o.turn-previous.intentTurn<=1?previous.intentTurn:undefined,last:o,bestDistance:Math.min(previous.bestDistance,o.distance),bestRouteDistance:minKnown(previous.bestRouteDistance,o.routeDistance),bestScoreRoute:maxKnown(previous.bestScoreRoute,o.scoreRoute),stagnantTurns:improved?0:newTurn?(consecutive&&!previous.turnImproved?previous.stagnantTurns+1:0):previous.stagnantTurns,observedTurns:previous.observedTurns+Number(newTurn),turnImproved:improved||(!newTurn&&previous.turnImproved)});
}
export function offensiveSearchPressure(memory:OffensiveMemory|null):'normal'|'broaden'|'urgent-broaden'{
 return !memory||memory.stagnantTurns<2?'normal':memory.stagnantTurns<4?'broaden':'urgent-broaden';
}
