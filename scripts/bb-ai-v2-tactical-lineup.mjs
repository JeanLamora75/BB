import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
export function tacticalLineup(team,offensive,defensive){
 const formation=(id,mode)=>{
  const t=catalog.tactics.find(t=>t.id===id&&t.mode===mode);
  if(!t||team.players.length<11)throw Error('Formation de benchmark invalide');
  return {strategyId:t.strategyId,preferredFlank:t.preferredFlank,parameters:t.parameters,
   starters:t.slots.map((s,i)=>({player_id:team.players[i].id,cell:s.cell})),
   substitutes:team.players.slice(11).map(p=>p.id)};
 };
 return {catalogVersion:String(catalog.schemaVersion),offensive:formation(offensive,'offensive'),defensive:formation(defensive,'defensive')};
}
