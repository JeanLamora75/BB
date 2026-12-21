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
