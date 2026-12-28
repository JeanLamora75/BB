import {TEAMS,RNG_VERSION,type Team,type Side} from '../index.js';
import type {Level} from '../ai/search.js';
import {EVALUATION_VERSION} from '../ai/evaluation.js';
import {DEFENSE_VERSION} from '../ai/defense.js';
import {REROLL_VERSION} from '../ai/rerolls.js';
import {OFFENSE_VERSION} from '../ai/offense.js';
import {FALLBACK_CONFIG} from '../ai/fallback.js';
import {validateTurnsPerHalf} from '../match/rules.js';
import {AI_CONFIG} from '../ai/paths.js';

import {EXPERIMENTAL_PRESET,experimentalLimits} from '../ai/v2/experimental-config.js';
import type {AiVersion} from '../ai/match.js';
export type LabConfig={readonly teams:readonly [string,string];readonly levels:readonly [Level,Level];readonly seed:number;readonly receiver:Side;readonly turnsPerHalf?:number;readonly versions?:readonly [AiVersion,AiVersion];readonly v2Budgets?:readonly [number,number]};
export function labConfig(value:unknown):LabConfig{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Configuration attendue');
 const v=value as Record<string,unknown>;
 if(Object.keys(v).some(k=>!['teams','levels','seed','receiver','turnsPerHalf','versions','v2Budgets'].includes(k)))throw Error('Paramètre inconnu');
 const teams=v.teams,levels=v.levels;
 if(!Array.isArray(teams)||teams.length!==2||!teams.every(t=>typeof t==='string'&&TEAMS.some(x=>x.id===t)))throw Error('Deux équipes H/O/E attendues');
 if(!Array.isArray(levels)||levels.length!==2||!levels.every(l=>l==='A'||l==='B'||l==='C'))throw Error('Deux niveaux A/B/C attendus');
 if(typeof v.seed!=='number'||!Number.isInteger(v.seed)||v.seed<0||v.seed>0xffffffff)throw Error('Graine entière 0..4294967295 attendue');
 if(v.receiver!==0&&v.receiver!==1)throw Error('Premier receveur 0 ou 1 attendu');
 if(v.turnsPerHalf!==undefined&&typeof v.turnsPerHalf!=='number')throw Error('Tours par mi-temps invalides');
 const turnsPerHalf=validateTurnsPerHalf(v.turnsPerHalf??8);
 const versions=v.versions,budgets=v.v2Budgets;
 if(versions!==undefined&&(!Array.isArray(versions)||versions.length!==2||!versions.every(x=>x==='V1'||x==='V2'||x==='V2X')))throw Error('Versions IA invalides');
 if(budgets!==undefined&&(!Array.isArray(budgets)||budgets.length!==2||!budgets.every(x=>Number.isSafeInteger(x)&&x>0)||versions===undefined))throw Error('Budgets V2 invalides');
 return Object.freeze({...(versions===undefined?{}:{versions:Object.freeze([...versions]) as readonly [AiVersion,AiVersion]}),...(budgets===undefined?{}:{v2Budgets:Object.freeze([...budgets]) as readonly [number,number]}),...(v.turnsPerHalf===undefined?{}:{turnsPerHalf}),teams:Object.freeze([teams[0],teams[1]]) as readonly [string,string],levels:Object.freeze([levels[0],levels[1]]) as readonly [Level,Level],seed:v.seed,receiver:v.receiver});
}
export function labTeams(config:LabConfig):readonly [Team,Team]{
 return [TEAMS.find(t=>t.id===config.teams[0])!,TEAMS.find(t=>t.id===config.teams[1])!];
}
export function labManifest(input:unknown){
 const config=labConfig(input);
 return {schema:'bb-lab-manifest-v1' as const,qualification:'experimental' as const,config,...(config.versions?.includes('V2X')?{experimentalPreset:EXPERIMENTAL_PRESET,experimentalLimits:config.versions.map((v,i)=>v==='V2X'?experimentalLimits(config.v2Budgets?.[i]??AI_CONFIG[config.levels[i]!].budget):null)}:{}),teams:labTeams(config),rngVersion:RNG_VERSION,aiConfig:AI_CONFIG,fallbackConfig:FALLBACK_CONFIG,evaluationVersion:EVALUATION_VERSION,offenseVersion:OFFENSE_VERSION,defenseVersion:DEFENSE_VERSION,rerollVersion:REROLL_VERSION,limitations:['Moteur expérimental, conformité LRB6 non intégralement qualifiée.','Réception initiale imposée ; pas de progression persistante.','Replay des transitions observées, pas une reprise du moteur.','Pas de qualification G5/G6/G7.']};
}
