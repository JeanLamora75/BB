import type {Event,Side,Team} from '../index.js';
import type {Drive} from '../match/drive.js';
import type {MatchSession} from '../match/session.js';
import type {MatchDiagnostic,MatchTurnDiagnostic,AiVersion,V2MatchTurnDiagnostic,V2XTurnDiagnostic,V2XBonusDiagnostic} from '../ai/match.js';
import type {Level} from '../ai/search.js';
import {validateTurnsPerHalf} from '../match/rules.js';
import {EXPERIMENTAL_PRESET,experimentalLimits} from '../ai/v2/experimental-config.js';
import {AI_CONFIG} from '../ai/paths.js';
import {teamStats} from '../stats/team.js';
import {canonicalJson} from '../export/canonical.js';

export type ReplayState={half:number;phase:string;score:readonly number[];turns:readonly number[];
 receiver:Side;weather:string;rerolls:readonly number[];bribes:readonly number[];
 unavailable?:MatchSession['unavailable'];drive:null|ReturnType<Drive['replayView']>};
export type ReplayFrame={index:number;eventCount:number;operation:string;state:ReplayState};
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
export function observeState(s:MatchSession):ReplayState{
 const d=s.drive;
 return clone({half:s.half,phase:s.phase,score:s.score,turns:s.turns,receiver:s.receiver,
 weather:s.weather,rerolls:s.rerolls,bribes:s.bribes,unavailable:s.unavailable,drive:d?d.replayView():null});
}
const operations=['begin','stand','step','leap','resolveFailure','handoff','declarePass','chooseInterception','pass','startBlock','rerollBlock','resolveBlock','foul','resolveEjection','finishAction','endTurn','awardTouchback'] as const;
/** Only committed public commands; no hypothetical beam states or RNG access. */
export class ReplayRecorder{
 #frames:ReplayFrame[]=[];#attached=new WeakSet<Drive>();#depth=0;
 constructor(private readonly session:MatchSession){this.capture('match-start');session.observeSession(operation=>this.capture(operation));session.observeDrive((operation,state,eventCount)=>{const drive=state as NonNullable<ReplayState['drive']>;const observed=observeState(session);const phase=drive.view.closed?session.clockPhase:drive.view.bonus?'bonus':drive.view.landing?'landing':session.clockPhase;this.#frames.push({index:this.#frames.length,eventCount,operation,state:clone({...observed,phase,drive,weather:drive.view.weather,rerolls:drive.rerolls,bribes:drive.bribes})});});}
 capture(operation:string):void{
  this.#frames.push({index:this.#frames.length,eventCount:this.session.events().length,operation,state:observeState(this.session)});
 }
 attach():void{
  const d=this.session.drive;if(!d||this.#attached.has(d))return;
  this.#attached.add(d);
  for(const name of operations){
   const original=d[name] as (...args:unknown[])=>unknown;
   Object.defineProperty(d,name,{configurable:true,value:(...args:unknown[])=>{
    this.#depth++;
    try{return original.apply(d,args);}
    finally{this.#depth--;if(this.#depth===0)this.capture(name);}
   }});
  }
 }
 frames():readonly ReplayFrame[]{return clone(this.#frames);}
}
export type ReplayEnvelope={
 schema:'bb-replay-v1';eventVersion:1;coverage:'command-boundaries'|'observed-transitions';
 metadata:{teams:readonly [Team,Team];levels:readonly [Level,Level];seed:number;firstReceiver:Side;turnsPerHalf?:number;config:typeof AI_CONFIG;aiVersions?:readonly [AiVersion,AiVersion];v2EffectiveBudgets?:readonly [number,number];experimentalPreset?:string;experimentalLimits?:readonly (ReturnType<typeof experimentalLimits>|null)[]};
 j0:{score:readonly number[];statistics:MatchDiagnostic['statistics']};
 j1:readonly Event[];j2:{events:readonly Event[];frames:readonly ReplayFrame[];deltas?:readonly ReplayDelta[]};
 j3:readonly MatchTurnDiagnostic[];
 v2Diagnostics?:readonly V2MatchTurnDiagnostic[];
 v2xDiagnostics?:readonly V2XTurnDiagnostic[];
 v2xBonusDiagnostics?:readonly V2XBonusDiagnostic[];
};
const significant=new Set(['match-start','half-start','kickoff-draw','touchdown','turnover','injury','crowd-injury','foul-injury','kickoff-injury','ejection','empty-setup','match-end']);
export function makeReplay(teams:readonly [Team,Team],levels:readonly [Level,Level],seed:number,firstReceiver:Side,
 result:Omit<MatchDiagnostic,'replay'>,frames:readonly ReplayFrame[],turnsPerHalf=8):ReplayEnvelope{
 return clone({schema:'bb-replay-v1',eventVersion:1,coverage:'observed-transitions',
 metadata:{teams,levels,seed,firstReceiver,...(turnsPerHalf===8?{}:{turnsPerHalf}),config:AI_CONFIG,...(result.aiVersions?{aiVersions:result.aiVersions}:{}),...(result.v2EffectiveBudgets?{v2EffectiveBudgets:result.v2EffectiveBudgets,experimentalPreset:EXPERIMENTAL_PRESET,experimentalLimits:result.aiVersions?.map((v,i)=>v==='V2X'?experimentalLimits(result.v2EffectiveBudgets![i]!):null)??[]}:{})},j0:{score:result.score,statistics:result.statistics},
 j1:result.events.filter(e=>significant.has(e.type)),j2:{events:result.events,frames,deltas:replayDeltas(frames)},j3:result.aiDiagnostics,...(result.v2Diagnostics?{v2Diagnostics:result.v2Diagnostics}:{}),...(result.v2xDiagnostics?{v2xDiagnostics:result.v2xDiagnostics,v2xBonusDiagnostics:result.v2xBonusDiagnostics??[]}:{})});
}
/** Independent playback of recorded observations, not a rules re-simulation. */
export function validateReplay(replay:ReplayEnvelope):void{
 if(replay.schema!=='bb-replay-v1'||replay.eventVersion!==1||!['command-boundaries','observed-transitions'].includes(replay.coverage))throw new Error('Replay incompatible');
 const {metadata}=replay;
 if(metadata.aiVersions?.includes('V2X')){
  if(!Array.isArray(metadata.v2EffectiveBudgets)||metadata.v2EffectiveBudgets.length!==2||metadata.v2EffectiveBudgets.some(n=>!Number.isSafeInteger(n)||n<1))throw new Error('Budgets replay V2X invalides');
  if(typeof metadata.experimentalPreset!=='string'||!metadata.experimentalPreset||!Array.isArray(metadata.experimentalLimits)||metadata.experimentalLimits.length!==2)throw new Error('Preset replay V2X invalide');
  if(metadata.experimentalLimits.some((limit,i)=>metadata.aiVersions![i]==='V2X'?(!limit||limit.budget?.paths!==metadata.v2EffectiveBudgets![i]):limit!==null))throw new Error('Limites replay V2X incohérentes');
  if(!Array.isArray(replay.v2xDiagnostics)||!Array.isArray(replay.v2xBonusDiagnostics))throw new Error('Diagnostics replay V2X absents');
  for(const d of replay.v2xDiagnostics)if(![0,1].includes(d.side)||metadata.aiVersions[d.side]!=='V2X'||!Number.isSafeInteger(d.combatBudgetRefusals)||d.combatBudgetRefusals<0)throw new Error('Diagnostic replay V2X invalide');
  canonicalJson({metadata,v2xDiagnostics:replay.v2xDiagnostics,v2xBonusDiagnostics:replay.v2xBonusDiagnostics});
 }
 const turnsPerHalf=validateTurnsPerHalf(replay.metadata.turnsPerHalf??8);
 const {events,frames}=replay.j2;
 if(replay.coverage==='observed-transitions'){if(!replay.j2.deltas)throw new Error('Transitions absentes');const reconstructed=reconstructReplay(replay.j2.deltas);if(canonicalJson(reconstructed)!==canonicalJson(frames))throw new Error('Transitions incohérentes');}
 if(!events.every((e,i)=>e.seq===i&&e.version===1))throw new Error('Journal non contigu');
 if(!frames.length||frames[0]!.operation!=='match-start'||frames.at(-1)!.operation!=='match-end')throw new Error('Replay incomplet');
 let last=0;
 for(let i=0;i<frames.length;i++){
  const f=frames[i]!;
  if(f.index!==i||!Number.isInteger(f.eventCount)||f.eventCount<last||f.eventCount>events.length)throw new Error('Instantané invalide');
  last=f.eventCount;
 }
 const end=frames.at(-1)!;
 if(last!==events.length||end.state.phase!=='finished'||end.state.score.some((n,i)=>n!==replay.j0.score[i]))throw new Error('Fin de replay incohérente');
 if(replay.j0.score.length!==2||end.state.score.length!==2)throw new Error('Score replay invalide');
 const projected=teamStats(events,replay.metadata.teams,replay.j0.score);
 if(canonicalJson(projected)!==canonicalJson(replay.j0.statistics))throw new Error('Statistiques replay incohérentes');
 if(canonicalJson(events.filter(e=>significant.has(e.type)))!==canonicalJson(replay.j1))throw new Error('Résumé replay incohérent');
 for(const f of frames){
  const s=f.state;
  if(![1,2].includes(s.half)||s.turns.length!==2||s.turns.some(n=>!Number.isInteger(n)||n<0||n>turnsPerHalf)||s.score.length!==2||s.score.some(n=>!Number.isInteger(n)||n<0)||![0,1].includes(s.receiver))throw new Error('Horloge replay invalide');
  if(s.drive){const ids=new Set<number>(),cells=new Set<number>();for(const p of s.drive.view.players){if(!Number.isInteger(p.id)||p.id<0||p.id>31||ids.has(p.id))throw new Error('Identité replay invalide');ids.add(p.id);if(p.cell!==null){if(!Number.isInteger(p.cell)||p.cell<0||p.cell>=390||cells.has(p.cell))throw new Error('Position replay invalide');cells.add(p.cell);}}}
 }
}
export function replayAt(replay:ReplayEnvelope,index:number):ReplayState{
 validateReplay(replay);
 const frames=replay.j2.frames;
 if(!Number.isInteger(index)||index<0||index>=frames.length)throw new RangeError('Index replay invalide');
 return clone(frames[index]!.state);
}
/** Ordered field-level replacements, independent of the rules engine.
 * A frame is an observation, not an inferred regulatory outcome. */
export type ReplayDelta={index:number;eventCount:number;operation:string;changes:Partial<ReplayState>};
export function replayDeltas(frames:readonly ReplayFrame[]):readonly ReplayDelta[]{
 let previous:ReplayState|null=null;
 return frames.map(f=>{
  const changes:Partial<ReplayState>={};
  for(const key of Object.keys(f.state) as (keyof ReplayState)[]){
   if(previous===null||JSON.stringify(previous[key])!==JSON.stringify(f.state[key]))Object.assign(changes,{[key]:clone(f.state[key])});
  }
  previous=f.state;return {index:f.index,eventCount:f.eventCount,operation:f.operation,changes};
 });
}
export function reconstructReplay(deltas:readonly ReplayDelta[]):readonly ReplayFrame[]{
 let state:Partial<ReplayState>={},last=0;
 return deltas.map((d,i)=>{
  if(d.index!==i||!Number.isInteger(d.eventCount)||d.eventCount<last)throw new Error('Transition replay invalide');
  state={...state,...clone(d.changes)};last=d.eventCount;
  for(const key of ['half','phase','score','turns','receiver','weather','rerolls','bribes','drive'] as const)if(!(key in state))throw new Error('État initial incomplet');
  return {index:i,eventCount:last,operation:d.operation,state:clone(state) as ReplayState};
 });
}
export function narrateEvent(e:Event):string|null{
 const d=e.data;
 switch(e.type){
 case 'touchdown':return `Touchdown de l'équipe ${Number(d.side)+1} (joueur ${d.player}).`;
 case 'turnover':return `Fin d'action sur turnover — équipe ${Number(d.side)+1}, cause : ${d.cause}.`;
 case 'half-start':return 'Début de la seconde mi-temps.';
 case 'match-start':return 'Début du match.';
 case 'ejection':return `Expulsion du joueur ${d.player}.`;
 default:return null;
 }
}
