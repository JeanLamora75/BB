import { generateR04Maritime } from './generate-r04-maritime.mjs';

export function generateR12Maritime(pilot,r08,r12,prior) {
 if(r08.regionId!=='R08'||r12.regionId!=='R12')throw Error('Corpus R12 maritime incompatible');
 if(r12.report.interregionalCandidates.length)throw Error('Passage terrestre à examiner avant désenclavement maritime');
 // Ancrage expérimental : R08, proche de R12 sur la carte fictive BB.
 return generateR04Maritime(pilot,[r08],r12,prior);
}
