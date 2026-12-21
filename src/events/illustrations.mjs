// Event Modal V1 — centralized illustration identifiers (D05).
export const EVENT_ILLUSTRATIONS=Object.freeze({
 travel_preparation:'travel-preparation.webp',
 travel_normal:'travel-peaceful.webp',
 travel_incident:'travel-incident.webp',
 travel_merchant:'travel-merchant.webp',
 travel_surprise:'travel-good-surprise.webp',
 travel_arrival:'travel-arrival.webp',
 event_default:'event-fallback.webp'
});
export const DEFAULT_EVENT_ILLUSTRATION='event_default';
export const EVENT_ILLUSTRATION_FORMAT=Object.freeze({width:1536,height:512,format:'webp'});
export function isEventIllustrationCode(code){
 return typeof code==='string'&&Object.hasOwn(EVENT_ILLUSTRATIONS,code);
}
