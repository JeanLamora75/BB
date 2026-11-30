import type {Team,Side} from '../index.js';
import {simulateMatch,MatchDiagnosticError,type MatchDiagnostic} from '../ai/match.js';
import type {Level} from '../ai/search.js';
import {individualStats} from '../stats/individual.js';

/** Strict canonical JSON: sorted object keys, ordered arrays, no silent loss. */
export function canonicalJson(value:unknown):string{
 const seen=new Set<object>();
 function encode(v:unknown):string{
  if(v===null||typeof v==='boolean'||typeof v==='string')return JSON.stringify(v);
  if(typeof v==='number'){if(!Number.isFinite(v))throw new Error('Nombre non fini');return JSON.stringify(v);}
  if(typeof v!=='object')throw new Error('Valeur JSON non supportée');
  if(seen.has(v))throw new Error('Cycle JSON');seen.add(v);
  let result:string;
  if(Array.isArray(v)){const items:string[]=[];for(let i=0;i<v.length;i++){if(!Object.hasOwn(v,i))throw new Error('Tableau creux');items.push(encode(v[i]));}result='['+items.join(',')+']';}
  else {const proto=Object.getPrototypeOf(v);if(proto!==Object.prototype&&proto!==null)throw new Error('Objet JSON non supporté');const obj=v as Record<string,unknown>;result='{'+Object.keys(obj).sort().map(k=>JSON.stringify(k)+':'+encode(obj[k])).join(',')+'}';}
  seen.delete(v);return result;
 }
 return encode(value);
}
export function csvTable(columns:readonly string[],rows:readonly (readonly unknown[])[]):string{
 const escape=(v:unknown):string=>{
  if(v===null||v===undefined)return '';
  let s=typeof v==='object'?canonicalJson(v):String(v);
  // Protect text cells from spreadsheet formula injection. Numeric cells retain their sign.
  if(typeof v==='string'&&/^[\s]*[=+@-]/.test(s))s="'"+s;
  return /[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
 };
 return [columns.map(escape).join(','),...rows.map(r=>{if(r.length!==columns.length)throw new Error('Colonnes CSV incompatibles');return r.map(escape).join(',');})].join('\r\n')+'\r\n';
}
const playersColumns=['id','side','rosterId','actions','byAction','touchdowns','pickups','catches','passesAttempted','accurateThrows','completedPasses','interceptions','blocks','fouls','knockdownsSuffered','teamRerolls','skillRerolls','injuriesCaused','casualtiesCredited','eventStarPlayerPoints','starPlayerPoints'] as const;
const teamsColumns=['side','teamId','score','result','automaticPoints','touchdowns','actions','byAction','pickups','catches','handoffs','passesAttempted','accurateThrows','completedPasses','interceptions','casualtiesCredited','eventStarPlayerPoints','blocks','fouls','knockdownsSuffered','teamRerolls','skillRerolls','unattributedTeamRerolls','turnovers','turnoverSignals','turnoversByCause','bonusTurnovers','koSuffered','injuriesSuffered','stunsSuffered','ejections','koRecoveries','possessionTurnStarts','ballRecoveriesAndCatches'] as const;
const aiColumns=['half','step','side','level','bonus','turnCounters','budgetLimit','budgetBefore','budgetAfter','expanded','depthReached','projections','decisions','actions','ended','reason','error','budgetExhausted','budgetStops'] as const;
export function exportMatch(result:MatchDiagnostic){
 const individual=individualStats(result.events,result.replay.metadata.teams);
 const archive={schema:'bb-match-export-v1',status:'success',replay:result.replay,individual,summary:{score:result.score,turns:result.turns,steps:result.steps,expanded:result.expanded}} as const;
 return {archive,json:canonicalJson(archive),
  playersCsv:csvTable(playersColumns,individual.players.map(p=>playersColumns.map(k=>p[k]))),
  teamsCsv:csvTable(teamsColumns,result.statistics.teams.map(p=>teamsColumns.map(k=>p[k]))),
  aiCsv:csvTable(aiColumns,result.aiDiagnostics.map(p=>aiColumns.map(k=>p[k]))),
  eventsCsv:csvTable(['seq','version','type','data'],result.events.map(e=>[e.seq,e.version,e.type,e.data]))};
}
export function simulateExport(teams:readonly [Team,Team],levels:readonly [Level,Level],seed:number,receiver:Side){
 try{return exportMatch(simulateMatch(teams,levels,seed,receiver));}
 catch(e){
  const failure={schema:'bb-match-export-v1',status:'failure',metadata:{teams,levels,seed,receiver},error:{message:e instanceof Error?e.message:String(e),phase:e instanceof MatchDiagnosticError?e.phase:null,step:e instanceof MatchDiagnosticError?e.step:null},diagnostics:e instanceof MatchDiagnosticError?e.diagnostics:[],limitations:['Pas de résultat de match réussi ; journal partiel non disponible dans ce contrat.']} as const;
  return {archive:failure,json:canonicalJson(failure)};
 }
}
