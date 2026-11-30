import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {matchFingerprints} from '../dist/export/hash.js';
import {exportMatch} from '../dist/export/match.js';
import {sha256} from '../dist/export/hash.js';
const confrontations=[
 ['HH','H','H','A','A'],['HO','H','O','A','B'],['HE','H','E','B','C'],
 ['OO','O','O','B','B'],['OE','O','E','C','A'],['EE','E','E','C','C']
];
export const cases=confrontations.map(([id,a,b,x,y],i)=>({id,teams:[a,b],levels:[x,y],seed:17+i,receiver:i%2}));
export function seedCases(first,last){
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>100||last<first)throw Error('Plage de graines invalide (1..100)');
 return Array.from({length:last-first+1},(_,i)=>first+i).flatMap(seed=>confrontations.map(([id,a,b,x,y],i)=>({id:id+'-'+String(seed).padStart(3,'0'),teams:[a,b],levels:[x,y],seed,receiver:(seed+i)%2})));
}
export const runtimeNames=['node','chrome','firefox'];
export const fingerprintFields=['combined','metadata','result','individual','j0','j1','j2','j3','journal','states','file:json','file:playersCsv','file:teamsCsv','file:aiCsv','file:eventsCsv','file:tacticalJson'];
export function compareCase(c,entries){
 const differences=fingerprintFields.filter(k=>{
  const values=entries.map(r=>k==='combined'?r?.fingerprints?.combined:k.startsWith('file:')?r?.files?.[k.slice(5)]:r?.fingerprints?.sections?.[k]);
  return values.length!==3||values.some(v=>typeof v!=='string'||!/^[a-f0-9]{64}$/.test(v)||v!==values[0]);
 });
 const statuses=runtimeNames.map((_,i)=>entries[i]?.status??'not-executed');
 return {id:c.id,pass:entries.length===3&&entries.every(r=>r?.status==='success'&&JSON.stringify(r.case)===JSON.stringify(c))&&differences.length===0,differences,statuses};
}
export async function runCase(c){
 const teams=c.teams.map(id=>TEAMS.find(t=>t.id===id));
 try {
  const m=simulateMatch(teams,c.levels,c.seed,c.receiver);
  const ex=exportMatch(m);
  const fingerprints=await matchFingerprints(m);
  const files=Object.fromEntries(await Promise.all(['json','playersCsv','teamsCsv','aiCsv','eventsCsv','tacticalJson'].map(async k=>[k,await sha256(ex[k])])));
  return {case:c,status:'success',score:m.score,fingerprints,files};
 }catch(e){return {case:c,status:'failure',error:String(e),partial:e.partial??null,diagnostics:e.diagnostics??[]};}
}
