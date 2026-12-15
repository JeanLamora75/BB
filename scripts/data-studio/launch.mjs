import { createInterface } from 'node:readline/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import { launch } from './launcher-core.mjs';
import { diagnose } from './postgres-doctor.mjs';
import { runDataStudioSession } from './browser-session.mjs';
const [major,minor]=process.versions.node.split('.').map(Number);
if(process.platform!=='win32'||process.arch!=='x64'||major<22||(major===22&&minor<15)){
  console.error('BB-PG-001 : Windows x64 et Node.js >= 22.15 requis.');process.exitCode=1;
}else if(process.argv.slice(2).join(' ')==='--doctor'){
  const state=await diagnose();console.log(JSON.stringify(state));if(state.blocked)process.exitCode=1;
}else if((process.argv.length!==2&&process.argv.slice(2).join(' ')!=='--resume')||!process.stdin.isTTY){
  console.error('BB-PG-001 : lancement interactif requis.');process.exitCode=1;
}else{
  const io=createInterface({input:process.stdin,output:process.stdout});
  const controller=new AbortController();const cancel=()=>controller.abort();
  process.on('SIGINT',cancel);process.on('SIGTERM',cancel);io.on('SIGINT',cancel);io.on('close',cancel);
  const question=async prompt=>{if(controller.signal.aborted)return '';try{return await io.question(prompt,{signal:controller.signal});}catch(e){if(controller.signal.aborted)return '';throw e;}};
  let stage='Initialisation du lanceur';
  const safeCauses=new Set(['initdb failed; preparation preserved','unsafe directory','unsafe file','unexpected initialized version','cluster already exists','interrupted preparation: manual diagnosis required','incomplete cluster: manual diagnosis required','unsafe runtime directory','unsafe runtime file','unsafe PID file','PID file changed','uncertain status','port unavailable','residual PID identity mismatch','residual PID safety checks failed','residual PID changed','local cluster identity changed','recovery unconfirmed','startup unconfirmed','pg_ctl operation failed or timed out','pg_ctl execution failed','authenticated identity probe failed','server identity mismatch','local postmaster identity mismatch','postmaster identity changed','stop unconfirmed','ownership changed','instance not owned','interrupted preparation','cluster system identifier unavailable','invalid cluster manifest','local cluster identity mismatch','existing instance not running','unsafe cache','unsafe portrait directory','unsafe portrait private file','unsafe portrait directory permissions','unsafe portrait private file permissions','unsafe resource','marker','BB-DB: identite de connexion incorrecte','BB-DB: fichier identifiants invalide','BB-DB: repertoire identifiants invalide']);
  const detail=e=>{
    if(safeCauses.has(e?.message)||/^BB-PG-012 : (permissions du cluster existant non conformes ou non verifiables|protection du nouveau repertoire impossible)$/.test(e?.message??'')||/^BB-PLACES: [a-z ]+$/.test(e?.message??''))console.error('[BB] Cause : '+e.message);
    for(const code of [e?.bbDiagnostic,e?.code])if(/^[A-Z0-9_]{3,70}$/.test(code??''))console.error('[BB] Diagnostic : '+code);
    if(Number.isInteger(e?.exitCode))console.error('[BB] Code retour PostgreSQL : '+e.exitCode);
  };
  const progress=message=>{stage=message;console.log('[BB] '+message);};
  progress(stage);
  try{
    const root=fileURLToPath(new URL('../../',import.meta.url));
    progress('Verification des dependances Node.js');
    try{await import('pg');await import('sharp');}catch{
      if(!/^(o|oui)$/i.test((await question('Installer les dependances Node.js verrouillees du projet ? [o/N] ')).trim()))throw Error('BB-DATA-001 : dependances Node.js absentes.');
      const install=spawnSync('cmd.exe',['/d','/s','/c','corepack pnpm install --frozen-lockfile'],{cwd:root,stdio:'inherit',windowsHide:true});
      if(install.status!==0)throw Error('BB-DATA-001 : dependances Node.js absentes.');
    }
    progress('Preparation du runtime graphique portable');
    const python=join(root,'.bb-portrait-runtime','python-3.12.10-gfx-v2-h04-studio-amd64','python.exe');
    // Suspend readline while the portable preparer asks its own consent.
    io.pause();
    const prepared=spawnSync(process.execPath,[join(root,'scripts','bb-portrait-portable.mjs'),'--studio-runtime'],{cwd:root,stdio:'inherit',windowsHide:true});
    io.resume();
    if(prepared.status!==0)throw Error('BB-GFX-001 : runtime graphique indisponible');
    process.env.BB_PORTRAIT_PYTHON=python;
    const experimental=/^(o|oui)$/i.test((await question('Activer les essais de portraits candidats (sans sauvegarde) ? [o/N] ')).trim());
    process.env.BB_STUDIO_PORTRAIT_EXPERIMENTAL=experimental?'1':'0';
    const {prepareBinaries}=await import('./postgres-archive.mjs');
    const {prepareCluster}=await import('./postgres-config.mjs');
    const {createPostgresRuntime}=await import('./postgres-runtime.mjs');
    const {prepareDataStudio}=await import('./prepare-data-studio.mjs');
    const {startDataStudio}=await import('./server.mjs');
    const result=await launch({progress,currentStage:()=>stage,prepareData:session=>prepareDataStudio(session,progress,()=>controller.signal.aborted),inspect:diagnose,consent:async()=>/^(o|oui)$/i.test((await question('Telecharger PostgreSQL depuis EnterpriseDB ? [o/N] ')).trim()),cancelled:()=>controller.signal.aborted,prepareBinaries,prepareCluster,runtime:()=>createPostgresRuntime(progress),wait:async session=>{console.log(session.owned?'PostgreSQL BB actif.':'Instance BB reutilisee, aucun droit d arret.');console.log('Socle BB Data Studio disponible (bb / bb_test).');progress('Demarrage du serveur web Data Studio');await runDataStudioSession({start:startDataStudio,wait:()=>question('Entree pour terminer cette session. '),cancelled:()=>controller.signal.aborted});}},{resume:process.argv[2]==='--resume'});
    console.log('BB : '+result);
  }catch(e){console.error('[BB] Echec a l etape : '+(e.bbStage??stage));console.error(e.message==='BB-DATA-001 : dependances Node.js absentes.'?'BB-DATA-001 : executer corepack pnpm install --frozen-lockfile.':(e.message==='BB-DATA-002 : preparation non confirmee.'||e.message.startsWith('BB-DATA-003 :')||e.message.startsWith('BB-DATA-004 :'))?e.message:/^BB-PG-(?:\d{3}|MIGRATE)(?: : [a-zA-Z ]+)?$/.test(e.message)?e.message:'BB-PG-008 : operation non confirmee ; diagnostic requis.');detail(e);if(e.bbCleanupError){console.error('[BB] Echec secondaire pendant arret PostgreSQL.');detail(e.bbCleanupError);}process.exitCode=1;}
  finally{io.close();process.off('SIGINT',cancel);process.off('SIGTERM',cancel);}
}
