import {drawClubComposition,validateClubConfig} from './config.mjs';

// Only the orchestration layer decides the composition. Existing individual
// generator owns all sporting, demographic and morphological draws.
export async function prepareClubRoster(config,race,{loadSnapshot,generateBatch,db,choose}={}){
 const frozen=validateClubConfig(config);
 const composition=drawClubComposition(frozen,race,choose);
 const generator=(!loadSnapshot||!generateBatch)?await import('../../src/data-studio/services/player-generation.mjs'):null;
 const snapshot=await (loadSnapshot??generator.loadGenerationSnapshot)(db,race);
 const players=[];
 for(const [position,quantity] of Object.entries(composition)){
  // Deliberately defer graphics. No R2 conformance is claimed at this stage.
  const draft=await (generateBatch??generator.generatePlayerBatch)(snapshot,{race,position,quantity,malePercent:frozen.malePercent},{limit:frozen.size,portrait:async()=>({config:null,diagnostic:'PORTRAIT_GENERATOR_UNAVAILABLE'})});
  if(draft.players.length!==quantity||draft.players.some(p=>p.race_id!==race||p.position_id!==position||p.gender!=='male'||p.portrait_config!==null||p.portrait_path!==null||typeof p.id!=='string'))throw Error('Invalid club player draft');
  players.push(...draft.players);
 }
 if(players.length!==frozen.size||new Set(players.map(p=>p.id)).size!==frozen.size)throw Error('Incomplete or duplicate club player draft');
 return structuredClone({config:frozen,race,composition,referenceRevision:snapshot.revision,players});
}
