import { spawn } from 'node:child_process';
import { createApplicationServer } from '../server/application.mjs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { isAbsolute } from 'node:path';
import { runApplicationSession, serveUntilStopped, closeHttp, safeDiagnostic } from './app-launcher-core.mjs';
import { selectPortraitPython, prepareWorld } from './app-runtime-preparation.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));

const rawPort = process.env.BB_APP_PORT ?? '3000';
if (!/^\d+$/.test(rawPort) || Number(rawPort) > 65535) {
  console.error('BB_APP_PORT invalide (0 à 65535).');
  process.exitCode = 1;
} else if (process.env.NODE_ENV === 'production') {
  console.error('APP03 : déploiement production/TLS non qualifié.');
  process.exitCode = 1;
} else {
  let pool, server, runtime, stopTravelMonitor, stopRecruitmentMonitor, recruitmentDb, stage='Lecture de la configuration PostgreSQL';
  const controller=new AbortController();
  const cancel=()=>{
    if(!controller.signal.aborted){
      console.log('[BB] Arret demande : fermeture propre des connexions.');
      controller.abort();
    }
  };
  const signals=['SIGINT','SIGTERM','SIGHUP',...(process.platform==='win32'?['SIGBREAK']:[])];
  for(const signal of signals)process.on(signal,cancel);
  const progress=message=>{stage=message;console.log('[BB] '+message);};
  const diagnose=(where,error)=>console.error('[BB] '+where+' : '+safeDiagnostic(error));
  try {
    if(process.argv.includes('--build-world')){
      await prepareWorld(root,{signal:controller.signal,progress});
    }
    const { readCredentials } = await import('../src/data-studio/database.mjs');
    const secrets = await readCredentials().catch(e=>{if(e.code==='ENOENT') return null;throw e;});
    // Start-BB manages only the installed local cluster. A supplied URL is
    // externally managed, and an unconfigured APP02 remains public-only.
    if(!controller.signal.aborted&&process.argv.includes('--manage-postgres')&&secrets&&!process.env.BB_AUTH_DATABASE_URL){
      progress('Verification du cluster PostgreSQL local');
      const {prepareCluster}=await import('./data-studio/postgres-config.mjs');
      await prepareCluster({verifyOnly:true});
      const {createPostgresRuntime}=await import('./data-studio/postgres-runtime.mjs');
      runtime=createPostgresRuntime(progress);
    }
    await runApplicationSession({
      signal:controller.signal,runtime,
      cleanupError:diagnose,
      close:async()=>{
        try {await closeHttp(server);} finally {
          try {if(stopRecruitmentMonitor)await stopRecruitmentMonitor();} finally {if(stopTravelMonitor)await stopTravelMonitor();}
        }
        try{if(recruitmentDb)await recruitmentDb.close();}finally{if(pool)await pool.end();}
      },
      serve:async()=>{
        let auth;
        if (process.env.BB_AUTH_DATABASE_URL || secrets) {
          if(runtime && secrets && !process.env.BB_AUTH_DATABASE_URL){
            progress('Application des migrations et autorisations PostgreSQL locales');
            const {connectionOptions}=await import('../src/data-studio/database.mjs');
            const {migrateGameSchema}=await import('./bb-auth-migrate.mjs');
            const {Client}=(await import('pg')).default;
            const admin=new Client(connectionOptions('owner',secrets));
            try {
              await admin.connect();
              await migrateGameSchema(admin,secrets,'app');
            } finally {await admin.end();}
          }
          progress('Connexion PostgreSQL APP03');
          const {createPool,localGameUrl}=await import('../server/persistence/postgres.mjs');
          const {postgresAuthStore}=await import('../server/persistence/auth-store.mjs');
          ({pool}=await createPool('app','runtime',process.env.BB_AUTH_DATABASE_URL??localGameUrl('app',secrets)));
          progress('Verification du schema APP03');
          await pool.query('SELECT a.id FROM bb_game.accounts a LEFT JOIN bb_game.sessions s ON s.account_id=a.id LEFT JOIN bb_game.password_reset_tokens r ON r.account_id=a.id LEFT JOIN bb_game.managers m ON m.account_id=a.id LEFT JOIN bb_game.clubs c ON c.manager_id=m.id LIMIT 0');
          let mailer=null;
          if(process.env.BB_AUTH_MAILER_MODULE){
            progress('Chargement du transport de messagerie');
            const path=process.env.BB_AUTH_MAILER_MODULE;
            if(!isAbsolute(path))throw Error('Transport non autorisé');
            ({sendPasswordReset:mailer}=await import(pathToFileURL(path).href));
            if(typeof mailer!=='function')throw Error('Transport invalide');
          }
          auth={store:postgresAuthStore(pool),mailer};
          const {rows:[commerceReady]}=await pool.query("SELECT coalesce(has_function_privilege(current_user,to_regprocedure('bb_game.settle_item_purchase(uuid,text,integer,integer)'),'EXECUTE'),false) AS ready");
          if(commerceReady.ready){
            const {readShopCatalogue,resolveShopOffer}=await import('../server/commerce/shop.mjs');
            const {createCommerceTransaction}=await import('../server/commerce/transaction.mjs');
            const {readTavern,createTavernCommand}=await import('../server/commerce/tavern.mjs');
            auth.tavernRead=(accountId,placeId)=>readTavern(pool,accountId,placeId);
            const {rows:[tavernReady]}=await pool.query("SELECT coalesce(has_function_privilege(current_user,to_regprocedure('bb_game.settle_tavern_service(uuid,text,integer,integer,jsonb)'),'EXECUTE'),false) AS ready");
            if(tavernReady.ready){
              const {rows:[eventReady]}=await pool.query("SELECT coalesce(has_function_privilege(current_user,to_regprocedure('bb_game.lock_pending_event(uuid)'),'EXECUTE'),false) AND coalesce(has_function_privilege(current_user,to_regprocedure('bb_game.save_pending_event(uuid,uuid,integer,jsonb)'),'EXECUTE'),false) AND EXISTS(SELECT 1 FROM pg_catalog.pg_trigger WHERE tgname='guard_pending_event_club' AND tgrelid='bb_game.clubs'::regclass AND tgenabled IN ('O','A')) AND EXISTS(SELECT 1 FROM pg_catalog.pg_trigger WHERE tgname='guard_pending_event_player' AND tgrelid='public.players'::regclass AND tgenabled IN ('O','A')) AS ready");
              if(eventReady.ready){
                const {readPendingEvent,createPendingEventCommand}=await import('../server/events/pending-event.mjs');
                const {resumeTavernEvent}=await import('../server/commerce/tavern-pending.mjs');
                auth.pendingEventRead=accountId=>readPendingEvent(pool,accountId);
                auth.pendingEventCommand=createPendingEventCommand({pool,handlers:{tavern:resumeTavernEvent}});
                auth.tavernCommand=createTavernCommand(pool,{interactive:true});
              }
            }
            auth.commerceRead=(accountId,placeId)=>readShopCatalogue(pool,accountId,placeId);
            auth.commercePurchase=createCommerceTransaction({pool,resolveOffer:resolveShopOffer});
          }
          progress('Configuration du marché de recrutement');
          const {marketStorage}=await import('../server/recruitment/storage.mjs');
          const {recruitmentRepository}=await import('../server/recruitment/repository.mjs');
          const {createRecruitmentMarket}=await import('../server/recruitment/market.mjs');
          const {startRecruitmentMonitor}=await import('../server/recruitment/automatic.mjs');
          const {readFile}=await import('node:fs/promises');
          const raceReference=JSON.parse(await readFile(new URL('../data/references/races.json',import.meta.url),'utf8'));
          const raceIds=raceReference.races.map(race=>race.id);
          let processReplacements;
          if(secrets&&!process.env.BB_AUTH_DATABASE_URL){
            const {createDatabase}=await import('../src/data-studio/database.mjs');
            const {createPlayerGenerationSession}=await import('../src/data-studio/services/player-generation-session.mjs');
            const {loadGenerationSnapshot}=await import('../src/data-studio/services/player-generation.mjs');
            const {createReplacementProcessor}=await import('../server/recruitment/replacement.mjs');
            const python=selectPortraitPython(root);
            if(python)process.env.BB_PORTRAIT_PYTHON=python;
            recruitmentDb=await createDatabase('app',{secrets});
            await recruitmentDb.check();
            processReplacements=createReplacementProcessor({
              storage:marketStorage(root,'bb'),
              createSession:()=>createPlayerGenerationSession(recruitmentDb,{limit:1}),
              compatiblePositions:async race=>(await loadGenerationSnapshot(recruitmentDb,race)).profiles.map(p=>p.position),
              onError:error=>diagnose('Remplacement recrutement',error)
            });
          }
          const recruitmentMarket=createRecruitmentMarket({
            storage:marketStorage(root,'bb'),
            repository:recruitmentRepository(pool),
            listRaceIds:async()=>raceIds,
            processReplacements
          });
          const {createRecruitmentRead}=await import('../server/recruitment/read.mjs');
          const {createRecruitmentTransaction}=await import('../server/recruitment/transaction.mjs');
          const recruitmentStorage=marketStorage(root,'bb');
          auth.recruitmentRead=createRecruitmentRead({pool,market:recruitmentMarket,storage:recruitmentStorage});
          auth.recruitmentPurchase=createRecruitmentTransaction({repository:recruitmentRepository(pool),storage:recruitmentStorage,listRaceIds:async()=>raceIds,onError:error=>diagnose('Recrutement',error)});
          const {createPayrollScan}=await import('../server/club/payroll-monitor.mjs');
          const payrollScan=createPayrollScan(pool,{onError:error=>diagnose('Surveillance salaires',error)});
          stopRecruitmentMonitor=startRecruitmentMonitor(recruitmentMarket,{afterScan:payrollScan,onError:error=>{diagnose('Surveillance recrutement',error);console.error('[BB] Recrutement : '+(error?.message??'Erreur inconnue'));}});
          progress('Verification de la migration CLUB');
          const {rows:[foundation]}=await pool.query("SELECT to_regclass('bb_game.club_initializations') IS NOT NULL AS ready");
          if(foundation.ready){
            auth.trainingService=(await import('../server/club/training-read.mjs')).createTrainingReadService(pool);
            const {rows:[travelReady]}=await pool.query("SELECT to_regclass('bb_game.club_travels') IS NOT NULL AND to_regprocedure('bb_game.settle_club_travel(uuid,uuid,integer,jsonb,integer,jsonb,jsonb)') IS NOT NULL AS ready");
            if(travelReady.ready){
              auth.travelRead=(await import('../server/club/travel-read.mjs')).createTravelReadService(pool);
              auth.travelCommand=(await import('../server/club/travel-command.mjs')).createTravelCommand(pool);
              const {rows:[automaticReady]}=await pool.query("SELECT to_regprocedure('bb_game.list_interrupted_travels(integer)') IS NOT NULL AND to_regprocedure('bb_game.claim_automatic_travel(uuid,uuid,integer)') IS NOT NULL AS ready");
              if(automaticReady.ready){
                const {startAutomaticTravelMonitor}=await import('../server/club/travel-automatic.mjs');
                stopTravelMonitor=startAutomaticTravelMonitor(pool,auth.travelCommand,{onError:error=>diagnose('Surveillance voyages',error)});
              }else console.warn('[BB] Migrations de surveillance des voyages absentes.');

            }
            const {rows:[lineupReady]}=await pool.query("SELECT to_regprocedure('bb_game.save_lineup(uuid,jsonb,jsonb)') IS NOT NULL AS ready");
            if(lineupReady.ready)auth.lineupService=(await import('../server/club/lineup.mjs')).createLineupService(pool);
            progress('Configuration du moteur de portraits');
            const python=selectPortraitPython(root);
            if(python)process.env.BB_PORTRAIT_PYTHON=python;
            else {delete process.env.BB_PORTRAIT_PYTHON;console.warn('[BB] PORTRAIT_PYTHON_MISSING : BB/python/python.exe absent. La reprise du club restera bloquee.');}
            progress('Chargement du moteur CLUB');
            const [{createClubInitialization},{postgresClubRepository},{productionClubPortraits}]=await Promise.all([import('../server/club/initialization.mjs'),import('../server/club/repository.mjs'),import('../server/club/portraits.mjs')]);
            try{await (await import('../server/club/artwork.mjs')).initializePortraitCache();}catch(e){console.warn('[BB] Portrait cache initialization failed:',e.message);}
            auth.clubInitialization=createClubInitialization({repository:postgresClubRepository(pool),portraits:productionClubPortraits});
          }else console.log('[BB] Migration CLUB 003 absente : fondation indisponible. Executer pnpm db:auth:migrate avec PostgreSQL actif.');
        }else console.log('APP03 : PostgreSQL non configuré, accès privé fermé.');
        if(controller.signal.aborted)return;
        progress('Demarrage du serveur web Roughby');
        server=createApplicationServer({auth});
        await serveUntilStopped(server,{port:Number(rawPort),signal:controller.signal,onReady:address=>{
          const url='http://127.0.0.1:'+address.port;
          console.log('BB : '+url);
          console.log('[BB] Ctrl+C pour arreter proprement Roughby.');
          if(process.argv.includes('--open')&&process.platform==='win32'){
            const child=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore',windowsHide:true});
            child.on('error',()=>console.error('Ouvrir '+url));
            child.unref();
          }
        }});
      }
    });
  }catch(error){
    diagnose('Echec a l etape '+stage,error);
    if(error?.code==='WORLD_COMPILER_MISSING')console.error('[BB] Installer les dependances verrouillees : pnpm install --frozen-lockfile.');
    console.error('APP03 : démarrage ou arrêt non confirmé.');
    process.exitCode=1;
  }finally{
    for(const signal of signals)process.off(signal,cancel);
  }
}
