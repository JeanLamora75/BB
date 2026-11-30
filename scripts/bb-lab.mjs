import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {labManifest} from '../dist/lab/config.js';
import {simulateMatch,MatchDiagnosticError} from '../dist/ai/match.js';
import {exportMatch,canonicalJson} from '../dist/export/match.js';
import {matchFingerprints,hashCanonical} from '../dist/export/hash.js';
import {validateReplay} from '../dist/replay/replay.js';
const help='BB Lab expérimental\nnode scripts/bb-lab.mjs run --config fichier.json --out nouveau-dossier\nnode scripts/bb-lab.mjs run --teams H,O --levels A,B --seed 17 --receiver 0 --out nouveau-dossier\nnode scripts/bb-lab.mjs inspect --archive fichier.json';
function flags(args,allowed){
 const o={};for(let i=0;i<args.length;i+=2){const k=args[i],v=args[i+1];if(!allowed.includes(k)||v===undefined||v.startsWith('--')||Object.hasOwn(o,k))throw Error('Option invalide : '+k);o[k]=v;}return o;
}
const write=(dir,name,value)=>writeFile(join(dir,name),value,{encoding:'utf8',flag:'wx'});
try{
 const [command,...args]=process.argv.slice(2);
 if(!command||command==='--help'){console.log(help);}
 else if(command==='inspect'){
  const f=flags(args,['--archive']);if(!f['--archive'])throw Error('--archive requis');
  const archive=JSON.parse(await readFile(f['--archive'],'utf8'));
  if(archive.schema!=='bb-match-export-v1'||archive.status!=='success')throw Error('Archive succès compatible requise');
  validateReplay(archive.replay);
  console.log(JSON.stringify({status:'success',qualification:'experimental',score:archive.replay.j0.score,events:archive.replay.j2.events.length,frames:archive.replay.j2.frames.length,coverage:archive.replay.coverage,archiveHash:await hashCanonical(archive)}));
 }else if(command==='run'){
  const f=flags(args,['--config','--teams','--levels','--seed','--receiver','--turns-per-half','--out']);
  if(!f['--out'])throw Error('--out requis (nouveau dossier)');
  const inline=['--teams','--levels','--seed','--receiver'];
  if(f['--config']&&(inline.some(k=>Object.hasOwn(f,k))||f['--turns-per-half']!==undefined))throw Error('Configuration fichier ou options directes, pas les deux');
  if(!f['--config']&&inline.some(k=>!Object.hasOwn(f,k)))throw Error('Toutes les options directes sont requises');
  if(!f['--config']&&(!/^\d+$/.test(f['--seed'])||!(/^[01]$/.test(f['--receiver']))))throw Error('Graine ou receveur invalide');
  const config=f['--config']?JSON.parse(await readFile(f['--config'],'utf8')):{teams:f['--teams'].split(','),levels:f['--levels'].split(','),seed:Number(f['--seed']),receiver:Number(f['--receiver']),...(f['--turns-per-half']===undefined?{}:{turnsPerHalf:Number(f['--turns-per-half'])})};
  const manifest=labManifest(config),dir=resolve(f['--out']);
  await mkdir(dir);
  await write(dir,'manifest.json',canonicalJson({...manifest,manifestHash:await hashCanonical(manifest),runtime:{node:process.version,commit:process.env.GITHUB_SHA??null}}));
  let result;
  try{result=simulateMatch(manifest.teams,manifest.config.levels,manifest.config.seed,manifest.config.receiver,undefined,manifest.config.turnsPerHalf);}
  catch(e){
   const failure={schema:'bb-match-export-v1',status:'failure',metadata:manifest.config,error:{message:e instanceof Error?e.message:String(e),phase:e instanceof MatchDiagnosticError?e.phase:null,step:e instanceof MatchDiagnosticError?e.step:null},partial:e instanceof MatchDiagnosticError?e.partial:null,diagnostics:e instanceof MatchDiagnosticError?e.diagnostics:[]};
   await write(dir,'failure.json',canonicalJson(failure));console.error('Simulation échouée : '+failure.error.message);process.exitCode=1;
  }
  if(result){
   const ex=exportMatch(result);validateReplay(result.replay);
   await write(dir,'archive.json',ex.json);
   for(const [file,data] of [['players.csv',ex.playersCsv],['teams.csv',ex.teamsCsv],['ai.csv',ex.aiCsv],['events.csv',ex.eventsCsv],['tactical.json',ex.tacticalJson]])await write(dir,file,data);
   const fingerprints=await matchFingerprints(result);await write(dir,'fingerprints.json',canonicalJson(fingerprints));
   console.log(JSON.stringify({status:'success',qualification:'experimental',score:result.score,combined:fingerprints.combined,output:dir}));
  }
 }else throw Error('Commande inconnue');
}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}
