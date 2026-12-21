// Event Modal V1 — additive narrative foundation (D01, D02, D04, D08).
// This module does not resolve events or activate immersive presentation.
export const NarrativeStatus=Object.freeze({
 OPENING:'OPENING',RESOLVING:'RESOLVING',NARRATIVE:'NARRATIVE',
 CHOICE:'CHOICE',FINALIZING:'FINALIZING',COMPLETED:'COMPLETED'
});
export const PresentationMode=Object.freeze({LEGACY:'legacy',IMMERSIVE:'immersive'});
export const ExecutionMode=Object.freeze({MANUAL:'manual',AUTOMATIC:'automatic'});

export function presentationMode(configuration){
 const mode=configuration?.presentationMode;
 if(mode===undefined)return PresentationMode.LEGACY;
 if(!Object.values(PresentationMode).includes(mode))throw new TypeError('Invalid event presentation mode');
 return mode;
}

export function createNarrativeState({opening=false,now}={}){
 if(typeof opening!=='boolean'||!Number.isFinite(now))throw new TypeError('Invalid narrative initialization');
 return {
  status:opening?NarrativeStatus.OPENING:NarrativeStatus.RESOLVING,
  executionMode:ExecutionMode.MANUAL,currentStep:null,version:0,
  decisions:[],rolls:[],effects:{applied:[],deferred:[]},
  lastSeenAt:new Date(now).toISOString(),summary:null,acknowledgedAt:null
 };
}

 // Narrative progression is independent of business resolution.
const transitions=Object.freeze({
 OPENING:['RESOLVING'],
 RESOLVING:['NARRATIVE','CHOICE','FINALIZING'],
 NARRATIVE:['RESOLVING','CHOICE','FINALIZING'],
 CHOICE:['RESOLVING'],
 FINALIZING:['COMPLETED'],
 COMPLETED:[]
});
export function advanceNarrativeState(state,nextStatus,{expectedVersion,currentStep=state?.currentStep??null,now}={}){
 if(!state||!Number.isSafeInteger(state.version)||state.version<0||
  state.version!==expectedVersion||state.version===Number.MAX_SAFE_INTEGER)
  throw Object.assign(Error('Narrative version conflict'),{status:409});
 if(!Object.hasOwn(transitions,state.status)||!transitions[state.status].includes(nextStatus))
  throw Object.assign(Error('Invalid narrative transition'),{status:409});
 if(!Number.isFinite(now))throw new TypeError('Invalid narrative timestamp');
 return {...state,status:nextStatus,currentStep,version:state.version+1,lastSeenAt:state.executionMode===ExecutionMode.MANUAL?new Date(now).toISOString():state.lastSeenAt};
}

 // Server-side interruption policy (D03); timestamps are supplied by the caller.
export const NarrativeTiming=Object.freeze({heartbeatMs:10000,timeoutMs:30000,scanMs:5000});
export function narrativeTimedOut(state,now){
 if(!Number.isFinite(now))throw new TypeError('Invalid narrative timestamp');
 const last=Date.parse(state?.lastSeenAt);
 if(!Number.isFinite(last))throw new TypeError('Invalid last seen timestamp');
 return state.status!==NarrativeStatus.COMPLETED&&state.executionMode===ExecutionMode.MANUAL&&now-last>=NarrativeTiming.timeoutMs;
}
export function switchNarrativeToAutomatic(state,now){
 if(state?.executionMode===ExecutionMode.AUTOMATIC)return state;
 if(!narrativeTimedOut(state,now))throw Object.assign(Error('Narrative interruption not established'),{status:409});
 if(!Number.isSafeInteger(state.version)||state.version<0||state.version===Number.MAX_SAFE_INTEGER)throw new TypeError('Invalid narrative version');
 return {...state,executionMode:ExecutionMode.AUTOMATIC,version:state.version+1};
}

 // A heartbeat is presence metadata, not a gameplay step: no version increment.
export function refreshNarrativePresence(state,now){
 if(!Number.isFinite(now))throw new TypeError('Invalid narrative timestamp');
 if(state?.executionMode!==ExecutionMode.MANUAL||state.status===NarrativeStatus.COMPLETED)
  throw Object.assign(Error('Narrative presence unavailable'),{status:409});
 const last=Date.parse(state.lastSeenAt);
 if(!Number.isFinite(last)||now<last)throw new TypeError('Invalid narrative timestamp');
 if(narrativeTimedOut(state,now))throw Object.assign(Error('Narrative interruption established'),{status:409});
 return {...state,lastSeenAt:new Date(now).toISOString()};
}
