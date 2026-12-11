import { generateR04Maritime } from './generate-r04-maritime.mjs';

// Choix expérimental : raccordement de l'Alaska à la façade Pacifique R01.
// Les régions continentales ne sont pas modifiées. L'audit maritime couvre toutes les surfaces BB.
export function generateR11Maritime(pilot,r01,r02,r11,r01r02) {
 if(r01.regionId!=='R01'||r02.regionId!=='R02'||r11.regionId!=='R11')throw Error('Corpus R11 maritime incompatible');
 if(r11.report.interregionalCandidates.length)throw Error('Passage terrestre à examiner avant désenclavement maritime');
 return generateR04Maritime(pilot,[r01],r11,[{nodes:r02.nodes,segments:r02.segments,routes:[]},r01r02]);
}
