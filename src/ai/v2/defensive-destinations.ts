import {coords} from '../../index.js';
import {historicalPassRange,interceptionCandidates,HISTORICAL_PASS_CHART} from '../../match/pass.js';
import {zones,type TacticalView} from '../paths.js';
import {analyzeGlobalThreat} from './defense.js';
import type {DestinationCandidate,DestinationSet} from './destinations.js';

export type DefensiveRole='pressure-carrier'|'mark-receiver'|'screen'|'cover-pass'|'recovery-ready'|'redistribute';
export type DefensiveDestination=Readonly<{candidate:DestinationCandidate;roles:readonly DefensiveRole[];carrierPressureGain:number;coveredLanes:readonly number[];lostLanes:readonly number[];markedReceivers:readonly number[];lostReceivers:readonly number[];coveredPasses:readonly number[];lostPasses:readonly number[];recoveryDistance:number|null}>;
const distance=(a:number,b:number)=>{const [x,y]=coords(a),[u,v]=coords(b);return Math.max(Math.abs(x-u),Math.abs(y-v));};

// Conditional single-player projection; no interception, knockdown or
// recovery is assumed. Preserve losses alongside gains.
export function classifyDefensiveDestinations(view:TacticalView,set:DestinationSet):readonly DefensiveDestination[]{
 const map=analyzeGlobalThreat(view);
 const loose=view.ball.kind==='loose'?view.ball.cell:null;
 if(!map&&loose===null)return Object.freeze([]);
 const anchor=map?.carrier.carrierCell??loose;
 if(anchor===null)return Object.freeze([]);
 const enemy=view.side===0?1:0;
 const lanes=(map?.lanes??[]).filter(l=>!l.occupiedByOpponent).map(l=>l.cell);
 const receivers=(map?.receivers??[]).filter(r=>r.advanced||r.scoringReach);
 const passTargets=receivers.filter(r=>{
  const range=historicalPassRange(anchor,r.cell);
  return range!==null&&!(view.weather==='blizzard'&&(range==='long'||range==='bomb'));
 });
 const covered=(v:TacticalView,at:number)=>zones(v,v.side,at)>0||v.players.some(p=>p.side===v.side&&p.cell===at);
 const marked=(v:TacticalView,at:number)=>zones(v,v.side,at)>0;
 const passCovered=(v:TacticalView,at:number)=>interceptionCandidates(anchor,at,enemy,v.players.map(p=>({id:p.id,side:p.side,cell:p.cell,tackle:p.status==='standing'})),HISTORICAL_PASS_CHART.interceptionWidth).length>0;
 const beforeLanes=new Set(lanes.filter(at=>covered(view,at)));
 const beforeReceivers=new Set(receivers.filter(r=>marked(view,r.cell)).map(r=>r.player));
 const beforePasses=new Set(passTargets.filter(r=>passCovered(view,r.cell)).map(r=>r.player));
 const out:DefensiveDestination[]=[];
 for(const candidate of set.candidates){
  if(candidate.path.hasBall)continue;
  const actor=view.players.find(p=>p.id===candidate.player&&p.side===view.side);
  if(!actor||actor.cell===null)continue;
  const from=actor.cell,to=candidate.at;
  const projected:TacticalView={...view,players:view.players.map(p=>p.id===actor.id?{...p,cell:to,status:'standing' as const}:p)};
  const carrierPressureGain=map?zones(projected,view.side,anchor)-zones(view,view.side,anchor):0;
  const afterLanes=new Set(lanes.filter(at=>covered(projected,at)));
  const afterReceivers=new Set(receivers.filter(r=>marked(projected,r.cell)).map(r=>r.player));
  const afterPasses=new Set(passTargets.filter(r=>passCovered(projected,r.cell)).map(r=>r.player));
  const added=(a:Set<number>,b:Set<number>)=>Object.freeze([...a].filter(n=>!b.has(n)));
  const coveredLanes=added(afterLanes,beforeLanes),lostLanes=added(beforeLanes,afterLanes);
  const markedReceivers=added(afterReceivers,beforeReceivers),lostReceivers=added(beforeReceivers,afterReceivers);
  const coveredPasses=added(afterPasses,beforePasses),lostPasses=added(beforePasses,afterPasses);
  const recoveryDistance=distance(to,anchor);
  const roles:DefensiveRole[]=[];
  if(carrierPressureGain>0)roles.push('pressure-carrier');
  if(markedReceivers.length)roles.push('mark-receiver');
  if(coveredLanes.length>lostLanes.length)roles.push('screen');
  if(coveredPasses.length)roles.push('cover-pass');
  if(recoveryDistance<=2&&recoveryDistance<distance(from,anchor)&&zones(projected,enemy,to)===0)roles.push('recovery-ready');
  if(map&&distance(from,anchor)<=2&&distance(to,anchor)>2&&carrierPressureGain===0&&lostLanes.length===0&&lostReceivers.length===0&&lostPasses.length===0&&(coveredLanes.length||markedReceivers.length||coveredPasses.length))roles.push('redistribute');
  if(!roles.length&&carrierPressureGain===0&&!coveredLanes.length&&!lostLanes.length&&!lostReceivers.length&&!lostPasses.length)continue;
  out.push(Object.freeze({candidate,roles:Object.freeze(roles),carrierPressureGain,coveredLanes,lostLanes,markedReceivers,lostReceivers,coveredPasses,lostPasses,recoveryDistance}));
 }
 return Object.freeze(out);
}
