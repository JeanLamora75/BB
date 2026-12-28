import {coords,neighbors,HEIGHT} from '../../index.js';
import {historicalPassRange,type PassRange} from '../../match/pass.js';
import type {TacticalView} from '../paths.js';
import type {DestinationCandidate,DestinationSet} from './destinations.js';
import type {TacticalSnapshotSession} from './tactical-snapshot.js';
type Snapshot=ReturnType<TacticalSnapshotSession['snapshot']>;
export type ReceiverRole='deep-receiver'|'wing'|'spread'|'unmarked'|'handoff-position'|'pass-position'|'endzone-receiver';
export type ReceiverDestination=Readonly<{candidate:DestinationCandidate;roles:readonly ReceiverRole[];carrier:number;depthAhead:number;goalDistance:number;distanceToCarrier:number;passRange:PassRange|null;receiverZones:number;opponentCoverageIncomplete:boolean;opponentArrivalActors:readonly number[];opponentArrivalUnknown:readonly number[];passUnused:boolean;handoffUnused:boolean}>;

// Positioning only: the current carrier stays fixed. Historical chart is
// the existing provisional range reference, not a certified legal pass.
export function classifyReceiverDestinations(view:TacticalView,set:DestinationSet,snapshot:Snapshot):readonly ReceiverDestination[]{
 if(view.ball.kind!=='held'||view.bonus)return Object.freeze([]);
 const id=view.ball.player;
 const carrier=view.players.find(p=>p.id===id&&p.side===view.side&&p.status==='standing');
 if(!carrier||carrier.cell===null)return Object.freeze([]);
 const from=carrier.cell,[x,y]=coords(from),enemy=view.side===0?1:0;
 const out:ReceiverDestination[]=[];
 for(const candidate of set.candidates){
  if(candidate.player===id||candidate.path.hasBall||candidate.at===from)continue;
  const actor=view.players.find(p=>p.id===candidate.player&&p.side===view.side);
  if(!actor||actor.cell===null)continue;
  const [u,v]=coords(candidate.at),[,oldY]=coords(actor.cell);
  const depthAhead=(u-x)*(view.attackX===25?1:-1);
  const distanceToCarrier=Math.max(Math.abs(u-x),Math.abs(v-y));
  const rawRange=historicalPassRange(from,candidate.at);
  const passRange=view.weather==='blizzard'&&(rawRange==='long'||rawRange==='bomb')?null:rawRange;
  const c=snapshot.control.cells[candidate.at]!,receiverZones=c.influence[enemy].length;
  const roles:ReceiverRole[]=[];
  if(depthAhead>=3)roles.push('deep-receiver');
  if(v<4||v>=HEIGHT-4)roles.push('wing');
  if(Math.abs(v-y)>Math.abs(oldY-y))roles.push('spread');
  if(receiverZones===0)roles.push('unmarked');
  if(neighbors(from).includes(candidate.at))roles.push('handoff-position');
  if(passRange!==null)roles.push('pass-position');
  if(u===view.attackX)roles.push('endzone-receiver');
  if(!roles.length)continue;
  out.push(Object.freeze({candidate,roles:Object.freeze(roles),carrier:id,depthAhead,goalDistance:Math.abs(view.attackX-u),distanceToCarrier,passRange,receiverZones,
   opponentCoverageIncomplete:!snapshot.control.reachAvailable[enemy]||snapshot.control.reachTruncated[enemy],
   opponentArrivalActors:Object.freeze(c.arrivals[enemy].map(a=>a.player)),opponentArrivalUnknown:c.unknown[enemy],
   passUnused:!view.used.includes('pass'),handoffUnused:!view.used.includes('handoff')}));
 }
 return Object.freeze(out);
}
