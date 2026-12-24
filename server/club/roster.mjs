import {drawClubComposition,validateClubConfig,validCompositions} from './config.mjs';

// Only the orchestration layer decides the composition. Existing individual
// generator owns all sporting, demographic and morphological draws.
export async function prepareClubRoster(config,race,{loadSnapshot,generateBatch,db,choose,composition:reserved,careerRank}={}){
 const frozen=validateClubConfig(config);
 const composition=reserved??drawClubComposition(frozen,race,choose);
 if(!Object.hasOwn(frozen.races,race)||!validCompositions(frozen.races[race],frozen.size).some(v=>Object.keys(v).length===Object.keys(composition).length&&Object.entries(v).every(([k,n])=>composition[k]===n)))throw Error("Invalid reserved composition");
 const generator=(!loadSnapshot||!generateBatch)?await import('../../src/data-studio/services/player-generation.mjs'):null;
 const snapshot=await (loadSnapshot??generator.loadGenerationSnapshot)(db,race);
 const players=[];
 for(const [position,quantity] of Object.entries(composition)){
  // Deliberately defer graphics. No R2 conformance is claimed at this stage.
  const draft=await (generateBatch??generator.generatePlayerBatch)(snapshot,{race,position,quantity,malePercent:frozen.malePercent,...(careerRank===undefined?{}:{careerRank})},{limit:frozen.size,portrait:async()=>({config:null,diagnostic:'PORTRAIT_GENERATOR_UNAVAILABLE'})});
  if(draft.players.length!==quantity||draft.players.some(p=>p.race_id!==race||p.position_id!==position||p.gender!=='male'||p.portrait_config!==null||p.portrait_path!==null||typeof p.id!=='string'))throw Error('Invalid club player draft');
  players.push(...draft.players);
 }
 if(players.length!==frozen.size||new Set(players.map(p=>p.id)).size!==frozen.size)throw Error('Incomplete or duplicate club player draft');
 return structuredClone({config:frozen,race,composition,referenceRevision:snapshot.revision,players});
}
