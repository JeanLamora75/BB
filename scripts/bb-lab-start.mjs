import {spawnSync,spawn} from 'node:child_process';
import {existsSync,readFileSync,mkdtempSync,renameSync,rmSync,cpSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const root=fileURLToPath(new URL('../',import.meta.url));process.chdir(root);
const require=createRequire(import.meta.url);
const start=performance.now();
const step=(p,message)=>console.log('[BB] '+p+'% - '+message);
const run=(args,quiet=false)=>spawnSync(process.execPath,args,{cwd:root,stdio:quiet?'pipe':'inherit',windowsHide:true});
const valid=()=>run(['scripts/bb-lab-check-build.mjs'],true).status===0;
const required=JSON.parse(readFileSync('package.json','utf8')).devDependencies.typescript;
// CardForge uses 5.7.3; its compiler is a supported offline fallback, tested separately in CI.
const compatible=new Set([required,'5.7.3']);
function compiler(){
 const candidates=[process.env.BB_TYPESCRIPT_PATH,join(root,'node_modules','typescript','bin','tsc'),join(root,'..','CardForge','node_modules','typescript','bin','tsc'),join(root,'..','cardforge','node_modules','typescript','bin','tsc')];
 try{candidates.push(require.resolve('typescript/bin/tsc'));}catch{}
 for(const candidate of candidates.filter(Boolean)){
  try{const p=resolve(candidate),version=JSON.parse(readFileSync(resolve(p,'../../package.json'),'utf8')).version;
   if(existsSync(p)&&compatible.has(version)){const probe=run([p,'--version'],true);if(probe.status===0&&probe.stdout.toString().trim()==='Version '+version)return {path:p,version};}
  }catch{}
 }
 return null;
}
function npmOffline(){const args=['install','--offline','--ignore-scripts','--no-audit','--no-fund','--no-package-lock','--save=false'];return process.platform==='win32'?spawnSync('cmd.exe',['/d','/s','/c','npm '+args.join(' ')],{cwd:root,stdio:'inherit',windowsHide:true}):spawnSync('npm',args,{cwd:root,stdio:'inherit'});}
try{
 step(5,'Vérification du build existant');
 if(valid())step(80,'Build à jour : aucune compilation nécessaire');
 else{
  step(15,'Sources modifiées : compilation locale nécessaire');
  let tsc=compiler();
  if(!tsc){step(25,'Recherche de TypeScript '+required+' dans le cache npm local');npmOffline();tsc=compiler();}
  if(!tsc)throw Error('TypeScript '+required+' absent du cache local. Récupérer la publication précompilée GitHub ou utiliser BB_TYPESCRIPT_PATH vers un compilateur local 5.8.3 ou 5.7.3. Aucun téléchargement réseau automatique.');
  step(35,'Compilation TypeScript locale '+tsc.version+' ('+tsc.path+')');
  const temp=mkdtempSync(join(root,'.bb-build-')),out=join(temp,'compiled'),backup=join(temp,'previous'),offlineBackup=join(temp,'offline-assets.js');
  let moved=false,installed=false,hadOffline=existsSync('lab/offline-assets.js');
  try{
   if(run([tsc.path,'-p','tsconfig.json','--outDir',out,'--noEmitOnError']).status!==0)throw Error('Compilation échouée : consulter les erreurs TypeScript ci-dessus.');
   if(hadOffline)cpSync('lab/offline-assets.js',offlineBackup);
   if(existsSync('dist')){renameSync('dist',backup);moved=true;}
   renameSync(out,'dist');installed=true;
   step(65,'Génération du cache hors ligne');
   if(run(['scripts/bb-lab-offline.mjs']).status!==0)throw Error('Génération du cache échouée');
   if(run(['scripts/bb-lab-check-build.mjs','--generate']).status!==0||!valid())throw Error('Vérification du build échouée');
  }catch(e){
   if(installed)rmSync('dist',{recursive:true,force:true});
   if(moved)renameSync(backup,'dist');
   if(installed){if(hadOffline)cpSync(offlineBackup,'lab/offline-assets.js');else rmSync('lab/offline-assets.js',{force:true});}
   throw e;
  }finally{rmSync(temp,{recursive:true,force:true});}
  step(80,'Compilation terminée et vérifiée');
 }
 step(100,'Prêt en '+((performance.now()-start)/1000).toFixed(2)+' s');
 if(!process.argv.includes('--check')){
  const child=spawn(process.execPath,['scripts/bb-lab-server.mjs','3007','--open'],{cwd:root,stdio:'inherit'});
  child.on('error',e=>{console.error(e.message);process.exitCode=1;});
  child.on('exit',code=>{process.exitCode=code??1;});
  process.on('SIGINT',()=>child.kill());process.on('SIGTERM',()=>child.kill());
 }
}catch(e){console.error('[BB] '+e.message);process.exitCode=1;}
