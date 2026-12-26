import {createPopulationHistory} from '../../src/data-studio/services/world-population-history.mjs';
import {selectPopulationEntries,runPopulationValidation} from '../../src/data-studio/services/world-population-validation.mjs';
import {preparePopulationBots,actOnBotProposal} from '../../src/data-studio/services/world-population-bots.mjs';
import {preparePopulationPlaces,editPlaceProposal,actOnPlaceProposal} from '../../src/data-studio/services/world-population-places.mjs';
import {randomUUID as populationSessionId} from 'node:crypto';
let populationPreview=null,populationValidation=null;
import {previewWorldPopulation} from '../../src/data-studio/services/world-population-simulation.mjs';
import {listNames,writeNames,similarNames,validateNames,populationNameAvailability} from '../../src/data-studio/services/world-population-names.mjs';
import {readPopulationProfiles,writePopulationProfiles} from '../../src/data-studio/services/world-population-profiles.mjs';
import {worldPopulationCoverage} from '../../src/data-studio/services/world-population.mjs';
import {readClubConfig,writeClubConfig} from '../../server/club/config.mjs';
import {createPlayerGenerationSession} from '../../src/data-studio/services/player-generation-session.mjs';
import {createPortraitLibrary} from '../../src/data-studio/services/portrait-library.mjs';
import {portraitGeneration} from '../../src/data-studio/services/portrait-generation.mjs';
import {inspectPortraitHistory} from '../../src/data-studio/services/portrait-history.mjs';
import {injuryStore} from '../../src/data-studio/services/injuries.mjs';
import {careerConfigStore} from '../../src/data-studio/services/player-career-config.mjs';
import {raceStore} from '../../src/data-studio/services/races.mjs';
import {createStudioPortraitService} from '../../src/portraits/por05-studio.mjs';
import {playerCatalog,listPlayers,getPlayer,savePlayer} from '../../src/data-studio/services/players.mjs';
import {exportPlacesCsv} from '../../src/data-studio/services/places-csv.mjs';
import {placeCatalog,getPlace,savePlace,deletePlace,savePlaceDefaults} from '../../src/data-studio/services/places.mjs';
import {businessLocalization,resolveMessages} from '../../src/data-studio/services/localization-integration.mjs';
import {exportTranslationCsv,previewTranslationCsv,confirmTranslationCsv} from '../../src/data-studio/services/translation-csv.mjs';
import {listTranslations,changeTranslation,previewTranslation,changeTranslations} from '../../src/data-studio/services/translation-manager.mjs';
import {laboratory} from '../../src/data-studio/services/laboratory.mjs';
import {previewItem} from '../../src/data-studio/services/items.mjs';
import {getObjective,storeObjective,previewObjective} from '../../src/data-studio/services/objectives.mjs';
import {listEventIllustrations,updateIllustrationMetadata,setIllustrationArchived,deleteIllustrationMetadata,importEventIllustration,replaceEventIllustration,duplicateEventIllustration} from '../../src/data-studio/services/event-illustrations.mjs';
import {previewEvent,resumeEventPreview} from '../../src/data-studio/services/events.mjs';
import {simulateResolution,resumeResolution,advance,advanceMatch,initialState} from '../../src/data-studio/services/simulation.mjs';
import {getResolution,storeResolution,drawResolution} from '../../src/data-studio/services/resolutions.mjs';
import {previewEffect} from '../../src/data-studio/services/effects.mjs';
import {csvColumns,serializeCsv,previewCsv,confirmCsv} from '../../src/data-studio/services/csv.mjs';
import {listImageFiles,readImageFile} from '../../src/data-studio/services/image-files.mjs';
import {listDatabaseDestinations} from '../../src/data-studio/services/geography.mjs';
import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {resolvePresentationAsset} from '../../server/routes.mjs';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {config,domain,refreshInjuryDomain,listRecords,saveRecord,deleteRecord,dependencies,updateWithDependencies} from '../../src/data-studio/services/references.mjs';
const assets={'/editors/recruitment.mjs':['editors/recruitment.mjs','text/javascript; charset=utf-8'],'/editors/world-population-bots.mjs':['editors/world-population-bots.mjs','text/javascript; charset=utf-8'],'/editors/world-population-proposals.mjs':['editors/world-population-proposals.mjs','text/javascript; charset=utf-8'],'/editors/world-population-names.mjs':['editors/world-population-names.mjs','text/javascript; charset=utf-8'],'/editors/world-population-profiles.mjs':['editors/world-population-profiles.mjs','text/javascript; charset=utf-8'],'/editors/world-population.mjs':['editors/world-population.mjs','text/javascript; charset=utf-8'],'/editors/event-simulation-modal.mjs':['editors/event-simulation-modal.mjs','text/javascript; charset=utf-8'],'/editors/event-illustrations.mjs':['editors/event-illustrations.mjs','text/javascript; charset=utf-8'],'/editors/injuries.mjs':['editors/injuries.mjs','text/javascript; charset=utf-8'],'/editors/club-initialization.mjs':['editors/club-initialization.mjs','text/javascript; charset=utf-8'],'/editors/player-generation.mjs':['editors/player-generation.mjs','text/javascript; charset=utf-8'],'/editors/portrait-revision.mjs':['editors/portrait-revision.mjs','text/javascript; charset=utf-8'],'/editors/portrait-modes.mjs':['editors/portrait-modes.mjs','text/javascript; charset=utf-8'],'/editors/races.mjs':['editors/races.mjs','text/javascript; charset=utf-8'],'/editors/players.mjs':['editors/players.mjs','text/javascript; charset=utf-8'],'/editors/effect-fields.mjs':['editors/effect-fields.mjs','text/javascript; charset=utf-8'],'/components/record-editor.mjs':['components/record-editor.mjs','text/javascript; charset=utf-8'],'/components/csv-download.mjs':['components/csv-download.mjs','text/javascript; charset=utf-8'],'/editors/places.mjs':['editors/places.mjs','text/javascript; charset=utf-8'],'/components/overview.mjs':['components/overview.mjs','text/javascript; charset=utf-8'],'/slate-studio.mjs':['slate-studio.mjs','text/javascript; charset=utf-8'],'/slate-studio.css':['slate-studio.css','text/css; charset=utf-8'],'/components/sponsor-view.mjs':['components/sponsor-view.mjs','text/javascript; charset=utf-8'],'/components/reference-csv.mjs':['components/reference-csv.mjs','text/javascript; charset=utf-8'],'/components/business-labels.mjs':['components/business-labels.mjs','text/javascript; charset=utf-8'],'/components/content-language.mjs':['components/content-language.mjs','text/javascript; charset=utf-8'],'/editors/localization.mjs':['editors/localization.mjs','text/javascript; charset=utf-8'],'/editors/laboratory.mjs':['editors/laboratory.mjs','text/javascript; charset=utf-8'],'/editors/items.mjs':['editors/items.mjs','text/javascript; charset=utf-8'],'/editors/objectives.mjs':['editors/objectives.mjs','text/javascript; charset=utf-8'],'/editors/events.mjs':['editors/events.mjs','text/javascript; charset=utf-8'],'/editors/simulation.mjs':['editors/simulation.mjs','text/javascript; charset=utf-8'],'/editors/resolutions.mjs':['editors/resolutions.mjs','text/javascript; charset=utf-8'],'/editors/effects.mjs':['editors/effects.mjs','text/javascript; charset=utf-8'],'/':['index.html','text/html; charset=utf-8'],'/app.mjs':['app.mjs','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8']};
function send(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));}
async function body(req,limit=65536){
 if(req.headers['content-type']!=='application/json')throw Object.assign(Error('JSON requis'),{status:415});
 let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>limit)throw Object.assign(Error('Corps trop volumineux'),{status:413});chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Object.assign(Error('JSON invalide'),{status:400});}
}
async function illustrationUpload(req){
 const data=await body(req,12*1024*1024);
 const encoded=data?.base64;
 if(typeof encoded!=='string'||encoded.length>Math.ceil(8*1024*1024/3)*4||! /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))throw Object.assign(Error('Encodage WebP invalide'),{status:400});
 const bytes=Buffer.from(encoded,'base64');
 return {code:data.code,name:data.name,category:data.category,bytes};
}
export async function startDataStudio({port=55434,db:provided,localizationOptions,imageOptions,portraitExperimental=process.env.BB_STUDIO_PORTRAIT_EXPERIMENTAL==='1'}={}){
 const db=provided??await createDatabase('app');let server,labDb,labOpening,portraits;
 let recruitmentAdmin;
 const token=randomBytes(32).toString('hex');
 let batchGeneration;
 const library=createPortraitLibrary();let libraryBusy=false;
 let historyBusy=false,historyWindow=0,historyCount=0;
 let generationBusy=false,generationWindow=0,generationCount=0;
 const matches=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)&&timingSafeEqual(Buffer.from(s),Buffer.from(token));
 try{
 let identity;try{identity=await db.check();}catch(e){e.bbDiagnostic='STUDIO_DATABASE_CHECK';throw e;}
 if((localizationOptions||imageOptions)&&(!provided||identity?.database!=='bb_test'||identity?.role!=='bb_test'))throw Error('Catalogues de qualification réservés à bb_test');
 try{portraits=await createStudioPortraitService({db,matches});}catch(e){e.bbDiagnostic=e.bbDiagnostic??'STUDIO_PORTRAIT_START';throw e;}
 batchGeneration=createPlayerGenerationSession(db,{store:portraits.store});
 server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob:; script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  try{
   const host='127.0.0.1:'+server.address().port;
   if(req.headers.host!==host|| (req.headers.origin!==undefined&&req.headers.origin!=='http://'+host))return send(res,403,{error:'Accès local uniquement'});
   const url=new URL(req.url,'http://'+host),path=url.pathname;
   if(req.method==='GET'&&Object.hasOwn(assets,path)){
    const [file,type]=assets[path];const content=await readFile(new URL('../../admin/data-studio/'+file,import.meta.url));
    res.writeHead(200,{'Content-Type':type});
    if(path==='/'&&localizationOptions)res.end(content.toString('utf8').replace('Administration locale · bb','QUALIFICATION — bb_test · catalogues temporaires'));
    else res.end(content);
    return;
   }
   if(req.method==='GET'&&['/app/shared/event-modal.mjs','/static/roughby-event-modal.css','/src/events/illustrations.mjs'].includes(path)){
    const asset=resolvePresentationAsset(path);
    if(!asset)return send(res,404,{error:'Ressource introuvable'});
    const content=await readFile(new URL('../../'+asset[0],import.meta.url));
    res.writeHead(200,{'Content-Type':asset[1]});res.end(content);return;
   }
   if(req.method==='GET'&&path.startsWith('/assets/ui/illustrations/')){
    const asset=resolvePresentationAsset(path);
    if(!asset||asset[1]!=='image/webp')return send(res,404,{error:'Illustration introuvable'});
    try{
     const root=await realpath(fileURLToPath(new URL('../../',import.meta.url)));
     const file=join(root,asset[0]);
     if(await realpath(file)!==file)return send(res,404,{error:'Illustration introuvable'});
     const content=await readFile(file);
     res.writeHead(200,{'Content-Type':'image/webp'});res.end(content);return;
    }catch(error){
     if(['ENOENT','ENOTDIR'].includes(error.code))return send(res,404,{error:'Illustration introuvable'});
     throw error;
    }
   }
   if(path==='/api/event-illustrations'||path.startsWith('/api/event-illustrations/')){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(path==='/api/event-illustrations'&&req.method==='GET')return send(res,200,await listEventIllustrations(db));
    if(path==='/api/event-illustrations'&&req.method==='POST')return send(res,201,await importEventIllustration(db,await illustrationUpload(req)));
    const match=/^\/api\/event-illustrations\/([a-z][a-z0-9_]{0,79})(?:\/(archive|replace|duplicate))?$/.exec(path);
    if(match){
     const [,code,action]=match;
     if(action==='replace'&&req.method==='PUT')return send(res,200,await replaceEventIllustration(db,code,(await illustrationUpload(req)).bytes));
     if(action==='duplicate'&&req.method==='POST')return send(res,201,await duplicateEventIllustration(db,code,await body(req)));
     if(!action&&req.method==='PUT')return send(res,200,await updateIllustrationMetadata(db,code,await body(req)));
     if(action==='archive'&&req.method==='PUT')return send(res,200,await setIllustrationArchived(db,code,(await body(req)).archived));
     if(!action&&req.method==='DELETE')return send(res,200,await deleteIllustrationMetadata(db,code));
    }
    return send(res,405,{error:'Méthode interdite'});
   }
   if(path==='/api/world-population/profiles'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='GET')return send(res,200,await readPopulationProfiles());
    if(req.method==='PUT'){const data=await body(req,524288);return send(res,200,await writePopulationProfiles(data.kind,data.rows));}
    return send(res,405,{error:'Méthode interdite'});
   }
   if(path==='/api/world-population/names/availability'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='GET')return send(res,405,{error:'Méthode interdite'});
    return send(res,200,await populationNameAvailability(db));
   }
   if(path==='/api/world-population/names'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='GET')return send(res,200,await listNames());
    if(req.method==='PUT'){const data=await body(req,1100000);return send(res,200,await writeNames(data?.id,data?.names,data?.revision));}
    if(req.method==='POST'){const data=await body(req,1100000);const names=validateNames(data?.names);const all=await listNames();const candidates=all.filter(x=>x.id!==data.id).flatMap(x=>x.names).concat(names);return send(res,200,{similarities:names.flatMap(name=>similarNames(name,candidates).map(other=>({name,other})))});}
    return send(res,405,{error:'Méthode interdite'});
   }
   if(path==='/api/world-population/history'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const history=createPopulationHistory((await db.check()).database);
    if(req.method==='GET')return send(res,200,await history.list());
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    const input=await body(req),report=await history.read(input.id);
    if(!input.resume)return send(res,200,history.summary(report));
    if(input.confirm!==true||populationValidation?.state==='running')return send(res,409,{error:'Confirmation requise ou opération en cours'});
    const release=await db.acquirePopulationLock();
    report.state='running';populationValidation=history.summary(report);
    const save=async job=>{await history.save({...job,entries:report.entries});};
    try{await save(populationValidation);}catch(e){populationValidation.state='failed';await release();throw e;}
    runPopulationValidation(db,report.entries,populationValidation,{save}).catch(()=>{populationValidation.state='failed';populationValidation.current=null;}).finally(release);
    return send(res,202,populationValidation);
   }
   if(path==='/api/world-population/validate'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='GET')return send(res,200,populationValidation??{state:'idle'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    const input=await body(req),preview=populationPreview;
    if(input.confirm!==true)return send(res,400,{error:'Confirmation obligatoire'});
    if(populationValidation?.state==='running'||preview?.botEditing||preview?.botJob||preview?.placeJob)return send(res,409,{error:'Opération en cours'});
    if(!preview||preview.id!==input.previewId||Date.now()-preview.created>3600000)return send(res,409,{error:'Simulation expirée'});
    const entries=selectPopulationEntries(preview,input);
    if(!entries.length)return send(res,409,{error:'Aucune proposition retenue'});
    const history=createPopulationHistory((await db.check()).database);
    if(populationValidation?.state==='running')return send(res,409,{error:'Validation en cours'});
    const job={id:populationSessionId(),createdAt:new Date().toISOString(),mode:preview.result.mode??'unknown',state:'running',total:entries.length,current:null,results:[]};
    const snapshot=structuredClone(entries);
    const save=async value=>history.save({...value,entries:snapshot});
    const release=await db.acquirePopulationLock();
    populationValidation=job;
    try{await save(job);}catch(e){job.state='failed';await release();throw e;}
    runPopulationValidation(db,snapshot,job,{save}).catch(()=>{job.state='failed';job.current=null;}).finally(release);
    return send(res,202,job);
   }
   if(path.startsWith('/api/world-population/')&&req.method==='POST'&&populationValidation?.state==='running')return send(res,409,{error:'Validation en cours'});
   if(path==='/api/world-population/simulate'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    const result=await previewWorldPopulation(db,await body(req,1100000));
    populationPreview={id:populationSessionId(),result,created:Date.now()};
    return send(res,200,{...result,previewId:populationPreview.id});
   }
   if(path==='/api/world-population/proposals'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    const input=await body(req);
    const preview=populationPreview;
    if(!preview||preview.id!==input.previewId||Date.now()-preview.created>3600000)return send(res,409,{error:'Simulation expirée : relancez-la'});
    if(!preview.prepared){preview.placeJob??=preparePopulationPlaces(db,preview.result);try{preview.prepared=await preview.placeJob;}finally{delete preview.placeJob;}}
    const prepared=preview.prepared;
    if(populationPreview!==preview)return send(res,409,{error:'Simulation remplacée'});
    preview.prepared=prepared;
    return send(res,200,{proposals:prepared.proposals,shortages:prepared.shortages,total:prepared.total});
   }
   if(path==='/api/world-population/proposals/edit'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    const input=await body(req);
    const preview=populationPreview;
    if(!preview?.prepared||preview.id!==input.previewId||Date.now()-preview.created>3600000)return send(res,409,{error:'Simulation expirée'});
    return send(res,200,input.action?actOnPlaceProposal(preview.prepared,input.id,input.action):editPlaceProposal(preview.prepared,input.id,input.patch??{}));
   }
   if(path==='/api/world-population/bots'||path==='/api/world-population/bots/roster'||path==='/api/world-population/bots/edit'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    const input=await body(req),preview=populationPreview;
    if(!preview||preview.id!==input.previewId||Date.now()-preview.created>3600000)return send(res,409,{error:'Simulation expirée'});
    if(path.endsWith('/edit')){
     if(!preview.bots)return send(res,409,{error:'Clubs non préparés'});
     if(preview.botEditing)return send(res,409,{error:'Modification en cours'});
     preview.botEditing=true;try{const {players,...club}=await actOnBotProposal(db,preview.bots,input.id,input);return send(res,200,{...club,playerCount:players.length});}finally{preview.botEditing=false;}
    }
    if(path.endsWith('/roster')){
     const club=preview.bots?.proposals.find(p=>p.clubId===input.id);
     return club?send(res,200,{players:club.players}):send(res,404,{error:'Club inconnu'});
    }
    if(!preview.bots){preview.botJob??=preparePopulationBots(db,preview.result);try{preview.bots=await preview.botJob;}finally{delete preview.botJob;}}
    if(populationPreview!==preview)return send(res,409,{error:'Simulation remplacée'});
    return send(res,200,{total:preview.bots.total,players:preview.bots.players,shortages:preview.bots.shortages,proposals:preview.bots.proposals.map(({players,...club})=>({...club,playerCount:players.length}))});
   }
   if(path==='/api/world-population/coverage'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='GET')return send(res,405,{error:'Méthode interdite'});
    return send(res,200,await worldPopulationCoverage(db));
   }
   if(path==='/api/recruitment'||path==='/api/recruitment/renew'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(!['bb','bb_test'].includes(identity?.database)||typeof db.connect!=='function')return send(res,503,{error:'Recrutement indisponible'});
    if(!recruitmentAdmin){
     const [{marketStorage},{recruitmentRepository},{createRecruitmentMarket},{createRecruitmentAdmin}]=await Promise.all([
      import('../../server/recruitment/storage.mjs'),import('../../server/recruitment/repository.mjs'),import('../../server/recruitment/market.mjs'),import('../../server/recruitment/admin.mjs')]);
     const races=JSON.parse(await readFile(new URL('../../data/references/races.json',import.meta.url),'utf8')).races.map(r=>r.id);
     const storage=marketStorage(fileURLToPath(new URL('../../',import.meta.url)),identity.database);
     const repository=recruitmentRepository(db);
     const market=createRecruitmentMarket({storage,repository,listRaceIds:async()=>races});
     recruitmentAdmin=createRecruitmentAdmin({storage,repository,market});
    }
    if(path==='/api/recruitment'&&req.method==='GET')return send(res,200,await recruitmentAdmin.read());
    if(path==='/api/recruitment'&&req.method==='POST')return send(res,200,await recruitmentAdmin.save(await body(req)));
    if(path==='/api/recruitment/renew'&&req.method==='POST')return send(res,200,await recruitmentAdmin.force((await body(req)).raceId));
    return send(res,405,{error:'Méthode interdite'});
   }
   if(path==='/api/club-initialization-config'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='GET')return send(res,200,await readClubConfig(db));
    if(req.method==='PUT')return send(res,200,await writeClubConfig(db,await body(req)));
    return send(res,405,{error:'Méthode interdite'});
   }
   if(path==='/api/players/portrait')return send(res,410,{error:'Utiliser le portrait versionné par identifiant joueur'});
   const libraryRoute=path.match(/^\/api\/portrait-library\/(list|verify|thumbnail|preview)$/);
   if(libraryRoute){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    if(libraryBusy)return send(res,429,{error:'Bibliothèque temporairement indisponible'});
    libraryBusy=true;try{return send(res,200,await library(libraryRoute[1],await body(req,8192)));}finally{libraryBusy=false;}
   }
   const generationRoute=path.match(/^\/api\/portrait-workshop\/(catalogue|generate|validate|preview)$/);
   if(generationRoute){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    const now=Date.now();if(now-generationWindow>=60000){generationWindow=now;generationCount=0;}
    if(generationBusy||generationCount>=12)return send(res,429,{error:'Atelier temporairement indisponible'});
    generationBusy=true;generationCount++;
    try{return send(res,200,await portraitGeneration(generationRoute[1],await body(req,262144),{experimental:portraitExperimental===true}));}finally{generationBusy=false;}
   }
   const historyRoute=path.match(/^\/api\/players\/([a-f0-9-]+)\/portrait-history$/i);
   if(historyRoute){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='GET')return send(res,405,{error:'Méthode interdite'});
    const revision=url.searchParams.get('revision');
    if(!revision||revision.length>128||!Number.isFinite(Date.parse(revision))||[...url.searchParams.keys()].length!==1)return send(res,400,{error:'Révision requise'});
    const now=Date.now();if(now-historyWindow>=60000){historyWindow=now;historyCount=0;}
    if(historyBusy||historyCount>=12)return send(res,429,{error:'Diagnostic temporairement indisponible'});
    historyBusy=true;historyCount++;
    try{return send(res,200,await inspectPortraitHistory(db,historyRoute[1],revision));}finally{historyBusy=false;}
   }
   if(await portraits.handle(req,res,url))return;
   if(path==='/api/injuries'&&req.method==='GET')return send(res,200,await injuryStore.list());
   const injuryRoute=path.match(/^\/api\/injuries\/([A-Za-z][A-Za-z0-9_-]{0,79})$/);
   if(injuryRoute&&['PUT','POST'].includes(req.method)){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(localizationOptions)return send(res,403,{error:'Catalogue réel protégé en qualification'});
    const updated=await injuryStore[req.method==='POST'?'create':'change'](injuryRoute[1],await body(req));
    await refreshInjuryDomain();
    return send(res,200,updated);
   }
   if(path==='/api/races'&&req.method==='GET')return send(res,200,await raceStore.list());
   const raceRoute=path.match(/^\/api\/races\/([A-Za-z][A-Za-z0-9_-]{0,79})$/);
   if(raceRoute&&req.method==='PUT'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    return send(res,200,await raceStore.change(raceRoute[1],await body(req)));
   }
   if(path==='/api/players/career-config'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='GET')return send(res,200,await careerConfigStore.list());
    if(req.method==='PUT'){const input=await body(req,131072);return send(res,200,await careerConfigStore.save(input.config,input.revision));}
    return send(res,405,{error:'Méthode interdite'});
   }
   const batchRoute=path.match(/^\/api\/players\/generation\/(catalogue|preview|cancel|confirm)$/);
   if(batchRoute){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method!=='POST')return send(res,405,{error:'Méthode interdite'});
    return send(res,200,await batchGeneration(batchRoute[1],await body(req,131072)));
   }
   if(path==='/api/players/catalog'&&req.method==='GET')return send(res,200,await playerCatalog());
   const playerRoute=path.match(/^\/api\/players(?:\/([a-f0-9-]+))?$/i);
   if(playerRoute){
    const id=playerRoute[1];
    if(req.method==='GET')return send(res,200,id?await getPlayer(db,id):await listPlayers(db,url.searchParams));
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='POST'&&!id)return send(res,201,await savePlayer(db,await body(req)));
    if(req.method==='PUT'&&id)return send(res,200,await savePlayer(db,await body(req),id));
    return send(res,405,{error:'Opération interdite'});
   }
   if(path==='/api/places/catalog'&&req.method==='GET')return send(res,200,await placeCatalog(db));
   const placeCsv=path.match(/^\/api\/places\/csv\/(place_types|place_templates|places)$/);
   if(placeCsv){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(!['GET','POST'].includes(req.method))return send(res,405,{error:'Opération interdite'});
    const ids=req.method==='POST'?(await body(req,1100000))?.ids:null;
    if(req.method==='POST'&&!Array.isArray(ids))return send(res,400,{error:'Liste des identifiants requise'});
    const csv=await exportPlacesCsv(db,placeCsv[1],ids);
    res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="'+placeCsv[1]+'.csv"'});res.end(csv);return;
   }
   const defaultsRoute=path.match(/^\/api\/places\/place_types\/([a-z][a-z0-9_]{0,79})\/defaults$/);
   if(defaultsRoute&&req.method==='PUT'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    return send(res,200,await savePlaceDefaults(db,defaultsRoute[1],await body(req,524288)));
   }
   const placeRoute=path.match(/^\/api\/places\/(places|place_templates)(?:\/([a-z][a-z0-9_]{0,79}))?$/);
   if(placeRoute){
    const [,kind,id]=placeRoute;
    if(req.method==='GET'&&id)return send(res,200,await getPlace(db,kind,id));
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='POST'&&!id)return send(res,201,await savePlace(db,kind,await body(req,524288)));
    if(req.method==='PUT'&&id)return send(res,200,await savePlace(db,kind,await body(req,524288),id));
    if(req.method==='DELETE'&&id)return send(res,200,await deletePlace(db,kind,id));
    return send(res,405,{error:'Opération interdite'});
   }
   if(req.method==='GET'&&path==='/api/destinations')return send(res,200,await listDatabaseDestinations(db));
   const images=path.match(/^\/api\/image-files\/(items|sponsors|territories|destinations|places)(?:\/([a-z0-9_.-]+)\/preview)?$/);
   if(req.method==='GET'&&images){if(!images[2])return send(res,200,await listImageFiles(images[1],imageOptions));const image=await readImageFile(images[1],images[2],imageOptions);res.writeHead(200,{'Content-Type':image.mime,'Content-Length':image.bytes.length});res.end(image.bytes);return;}
   if(req.method==='GET'&&path==='/api/config')return send(res,200,{config,domain,token,initialState:initialState()});
   if(['/api/localization/catalog','/api/localization/business','/api/localization/resolve'].includes(path)){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='GET'&&path.endsWith('/catalog'))return send(res,200,await listTranslations(localizationOptions));
    if(req.method==='GET'&&path.endsWith('/business'))return send(res,200,await businessLocalization(db,localizationOptions));
    if(req.method==='POST'&&path.endsWith('/resolve'))return send(res,200,await resolveMessages(await body(req),localizationOptions));
    return send(res,405,{error:'Opération interdite'});
   }
   if(path.startsWith('/api/localization/csv/')){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const action=path.slice('/api/localization/csv/'.length);
    if(req.method==='GET'&&['template','export'].includes(action)){
     const csv=await exportTranslationCsv({template:action==='template',domain:url.searchParams.get('domain')||null},localizationOptions);
     res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="translations.csv"'});res.end(csv);return;
    }
    if(req.method==='POST'&&['preview','confirm'].includes(action)){
     const data=await body(req,1100000);
     return send(res,200,action==='preview'?await previewTranslationCsv(data.text,localizationOptions):await confirmTranslationCsv(data.text,data.fingerprint,localizationOptions));
    }
    return send(res,405,{error:'Opération interdite'});
   }
   if(path==='/api/localization/batch'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='POST')return send(res,200,await changeTranslations(await body(req,1100000),localizationOptions));
    return send(res,405,{error:'Opération interdite'});
   }
   if(path==='/api/localization'||path==='/api/localization/preview'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(path==='/api/localization'&&req.method==='GET')return send(res,200,await listTranslations(localizationOptions));
    if(path==='/api/localization'&&req.method==='POST')return send(res,200,await changeTranslation(await body(req,1100000),localizationOptions));
    if(path==='/api/localization/preview'&&req.method==='POST')return send(res,200,await previewTranslation(await body(req,1100000),localizationOptions));
    return send(res,405,{error:'Opération interdite'});
   }

   if(path==='/api/mechanics/effects/preview'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const data=await body(req);return send(res,200,previewEffect(data?.effect,data?.state??initialState(),{source:data?.source??null,conditionResults:data?.conditionResults??{}}));
   }
   if(path==='/api/mechanics/resolutions/preview'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const data=await body(req);return send(res,200,drawResolution(data,data?.forcedCode??null));
   }
   if(req.method==='POST'&&(path==='/api/mechanics/simulation/draw'||path==='/api/mechanics/simulation/match')){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const data=await body(req,1100000);
    return send(res,200,path.endsWith('/draw')?await simulateResolution(db,data,{singleCharacterFallback:true}):advance(data?.state,data?.unit??'matches',data?.conditionResults??{}));
   }
   if(path==='/api/mechanics/simulation/resume'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const data=await body(req,1100000);
    return send(res,200,await resumeResolution(db,data,data?.continuation,data?.choiceCode,{singleCharacterFallback:true}));
   }
   const resolution=path.match(/^\/api\/mechanics\/resolutions(?:\/([a-z0-9_]+))?$/);
   if(resolution){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const id=resolution[1];
    if(req.method==='GET'&&id)return send(res,200,await getResolution(db,id));
    if(req.method==='POST'&&!id)return send(res,201,await storeResolution(db,await body(req)));
    if(req.method==='PUT'&&id)return send(res,200,await storeResolution(db,await body(req),id,req.headers['x-bb-confirm-shared']==='yes'));
    return send(res,405,{error:'Opération interdite'});
   }
   if(path==='/api/mechanics/events/preview'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    return send(res,200,await previewEvent(db,await body(req)));
   }
   if(path==='/api/mechanics/events/resume'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    return send(res,200,await resumeEventPreview(db,await body(req,1100000)));
   }
   if(path==='/api/mechanics/objectives/preview'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    return send(res,200,await previewObjective(db,await body(req,1100000)));
   }
   const objective=path.match(/^\/api\/mechanics\/objectives(?:\/([a-z0-9_]+))?$/);
   if(objective){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const id=objective[1];
    if(req.method==='GET'&&id)return send(res,200,await getObjective(db,id));
    if(req.method==='POST'&&!id)return send(res,201,await storeObjective(db,await body(req)));
    if(req.method==='PUT'&&id)return send(res,200,await storeObjective(db,await body(req),id,req.headers['x-bb-confirm-shared']==='yes'));
    return send(res,405,{error:'Opération interdite'});
   }
   if(path==='/api/mechanics/items/preview'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    return send(res,200,await previewItem(db,await body(req,1100000)));
   }
   if(path==='/api/laboratory'&&req.method==='POST'){
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    const data=await body(req);
    if(!labDb){labOpening??=(provided&&identity?.database==='bb_test'&&identity?.role==='bb_test'?Promise.resolve(db):createDatabase('test'));try{labDb=await labOpening;}catch(e){labOpening=null;throw e;}}
    await labDb.check();
    return send(res,200,await laboratory(labDb,data));
   }
   const csv=path.match(/^\/api\/csv\/([a-z_]+)\/(template|export|preview|confirm)$/);
   if(csv){
    const [,table,action]=csv;csvColumns(table);
    if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
    if(req.method==='GET'&&(action==='template'||action==='export')){
     const rows=action==='template'?[]:await listRecords(db,table);
     res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="'+table+'.csv"'});res.end(serializeCsv(table,rows));return;
    }
    if(req.method==='POST'&&(action==='preview'||action==='confirm')){
     const data=await body(req,1100000);
     return send(res,200,action==='preview'?await previewCsv(db,table,data?.text,imageOptions):await confirmCsv(db,table,data?.text,data?.fingerprint,imageOptions));
    }
    return send(res,405,{error:'Opération interdite'});
   }
   const dep=path.match(/^\/api\/references\/([a-z_]+)\/([A-Za-z0-9_-]+)\/dependencies$/);
   if(req.method==='GET'&&dep)return send(res,200,await dependencies(db,dep[1],dep[2]));
   const m=path.match(/^\/api\/references\/([a-z_]+)(?:\/([A-Za-z0-9_-]+))?$/);
   if(!m)return send(res,404,{error:'Route inconnue'});
   const [,table,code]=m;
   if(req.method==='GET'&&!code)return send(res,200,await listRecords(db,table,{includeCreatedAt:url.searchParams.get('metadata')==='creation'}));
   if(!matches(req.headers['x-bb-token']))return send(res,403,{error:'Session invalide'});
   if(req.method==='POST'&&!code)return send(res,201,await saveRecord(db,table,await body(req),undefined,imageOptions));
   if(req.method==='PUT'&&code)return send(res,200,await updateWithDependencies(db,table,code,await body(req),req.headers['x-bb-confirm-shared']==='yes',imageOptions));
   if(req.method==='DELETE'&&code)return send(res,200,await deleteRecord(db,table,code));
   return send(res,405,{error:'Opération interdite'});
  }catch(e){if(res.headersSent){res.end();return;}const messages={'23503':req.method==='DELETE'?'Suppression impossible : cette donnée est utilisée. Consultez ses dépendances.':'Relation inconnue : choisissez un enregistrement existant.','23505':'Code ou association déjà existant','23514':'Contrainte métier non respectée','22003':'Valeur numérique hors limites','40001':'Conflit concurrent : recommencez l’aperçu'};send(res,e.status??(messages[e.code]?409:500),{error:e.status?e.message:messages[e.code]??'Opération non confirmée'});}
 });
 server.requestTimeout=15000;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
 if(!provided)void portraits.warmExisting?.();
 return {url:'http://127.0.0.1:'+server.address().port+'/',close:async()=>{try{await new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeIdleConnections();});}finally{batchGeneration?.close();portraits?.close();try{if(labDb&&labDb!==db)await labDb.close();}finally{await db.close();}}}};
 }catch(e){batchGeneration?.close();portraits?.close();if(server?.listening)await new Promise(r=>server.close(r));await db.close();throw e;}
}
