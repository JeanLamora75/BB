// Stable internal taxonomy. Public response codes remain unchanged.
const groups={
 E1:['NO_PORTRAIT'],
 E2:['INVALID_REQUEST','INVALID_PROFILE','AUTH_REQUIRED','ACCESS_DENIED','PLAYER_NOT_FOUND','RENDER_NOT_FOUND','RATE_LIMITED'],
 E3:['AMBIGUOUS_MODE','INVALID_CONFIG','CUSTOM_INVALID'],
 E4:['UNSUPPORTED_CATALOGUE','RESOURCE_UNAVAILABLE','CUSTOM_MISSING'],
 E5:['CUSTOM_UNAVAILABLE','RENDER_FAILED','CACHE_UNAVAILABLE','SERVICE_BUSY','RESOLUTION_TIMEOUT','AUTHORIZATION_UNAVAILABLE'],
 E6:['INTERNAL_ERROR','FALLBACK_UNAVAILABLE']
};
const byCode=new Map(Object.entries(groups).flatMap(([family,codes])=>codes.map(code=>[code,family])));
const retryCodes=new Set(['CUSTOM_UNAVAILABLE','RENDER_FAILED','CACHE_UNAVAILABLE','SERVICE_BUSY','RESOLUTION_TIMEOUT']);
const retained=new Set(['INVALID_CONFIG','CUSTOM_INVALID','UNSUPPORTED_CATALOGUE','RESOURCE_UNAVAILABLE','CUSTOM_MISSING']);
export function classifyIncident(code,cause){
 const publicCode=byCode.has(code)?code:'INTERNAL_ERROR';
 let family=byCode.get(publicCode);
 // Trusted internal cause may refine a technical incident, never a business or access error.
 if(family==='E5'&&cause==='durable')family='E6';
 const recovery=family==='E6'&&retryCodes.has(publicCode)?'durable':retained.has(publicCode)?'durable':retryCodes.has(publicCode)?'backoff':'none';
 return {code:publicCode,family,recovery,retryable:recovery==='backoff'};
}
