import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {matchFingerprints} from '../dist/export/hash.js';
import {exportMatch} from '../dist/export/match.js';
import {sha256} from '../dist/export/hash.js';
export const cases=[
 ['HH','H','H','A','A'],['HO','H','O','A','B'],['HE','H','E','B','C'],
 ['OO','O','O','B','B'],['OE','O','E','C','A'],['EE','E','E','C','C']
].map(([id,a,b,x,y],i)=>({id,teams:[a,b],levels:[x,y],seed:17+i,receiver:i%2}));
export async function runCase(c){
 const teams=c.teams.map(id=>TEAMS.find(t=>t.id===id));
 try {
  const m=simulateMatch(teams,c.levels,c.seed,c.receiver);
  const ex=exportMatch(m);
  const fingerprints=await matchFingerprints(m);
  const files=Object.fromEntries(await Promise.all(['json','playersCsv','teamsCsv','aiCsv','eventsCsv'].map(async k=>[k,await sha256(ex[k])])));
  return {case:c,status:'success',score:m.score,fingerprints,files};
 }catch(e){return {case:c,status:'failure',error:String(e),partial:e.partial??null,diagnostics:e.diagnostics??[]};}
}
