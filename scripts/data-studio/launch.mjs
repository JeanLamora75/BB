import { createInterface } from 'node:readline/promises';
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
  const progress=message=>{stage=message;console.log('[BB] '+message);};
  progress(stage);
  try{
    const {prepareBinaries}=await import('./postgres-archive.mjs');
    const {prepareCluster}=await import('./postgres-config.mjs');
    const {createPostgresRuntime}=await import('./postgres-runtime.mjs');
    const {prepareDataStudio}=await import('./prepare-data-studio.mjs');
    const {startDataStudio}=await import('./server.mjs');
    const result=await launch({progress,prepareData:session=>prepareDataStudio(session,progress,()=>controller.signal.aborted),inspect:diagnose,consent:async()=>/^(o|oui)$/i.test((await question('Telecharger PostgreSQL depuis EnterpriseDB ? [o/N] ')).trim()),cancelled:()=>controller.signal.aborted,prepareBinaries,prepareCluster,runtime:()=>createPostgresRuntime(progress),wait:async session=>{console.log(session.owned?'PostgreSQL BB actif.':'Instance BB reutilisee, aucun droit d arret.');console.log('Socle BB Data Studio disponible (bb / bb_test).');await runDataStudioSession({start:startDataStudio,wait:()=>question('Entree pour terminer cette session. '),cancelled:()=>controller.signal.aborted});}},{resume:process.argv[2]==='--resume'});
    console.log('BB : '+result);
  }catch(e){console.error('[BB] Echec a l etape : '+stage);console.error(e.message==='BB-DATA-001 : dependances Node.js absentes.'?'BB-DATA-001 : executer corepack pnpm install --frozen-lockfile.':(e.message==='BB-DATA-002 : preparation non confirmee.'||e.message.startsWith('BB-DATA-003 :'))?e.message:/^BB-PG-(?:\d{3}|MIGRATE)(?: : [a-zA-Z ]+)?$/.test(e.message)?e.message:'BB-PG-008 : operation non confirmee ; diagnostic requis.');process.exitCode=1;}
  finally{io.close();process.off('SIGINT',cancel);process.off('SIGTERM',cancel);}
}
