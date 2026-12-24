import {mkdir,open,readFile,rename,unlink} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {defaultMarketConfig,validateMarketConfig} from './config.mjs';

export function marketStorage(root,database){
 if(!['bb','bb_test'].includes(database))throw Error('Environnement recrutement invalide');
 const directory=resolve(root,'pgsql','recruitment',database);
 function racePath(raceId){
  if(typeof raceId!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(raceId))throw Error('Race invalide');
  // Hex encoding avoids Windows reserved names and case-insensitive collisions.
  return join(directory,'race-'+Buffer.from(raceId,'utf8').toString('hex')+'.json');
 }
 async function read(path){
  try{return JSON.parse(await readFile(path,'utf8'));}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
 }
 async function write(path,value){
  await mkdir(dirname(path),{recursive:true});
  const temporary=path+'.'+randomUUID()+'.tmp';
  try{
   const handle=await open(temporary,'wx',0o600);
   try{await handle.writeFile(JSON.stringify(value,null,2)+'\n','utf8');await handle.sync();}
   finally{await handle.close();}
   await rename(temporary,path);
   if(process.platform!=='win32'){
    const dir=await open(dirname(path),'r');
    try{await dir.sync();}finally{await dir.close();}
   }
  }finally{await unlink(temporary).catch(error=>{if(error.code!=='ENOENT')throw error;});}
 }
 function validate(state,raceId){
  if(!state||state.raceId!==raceId||!Array.isArray(state.playerIds)||
   state.playerIds.some(id=>typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))||
   new Set(state.playerIds.map(id=>id.toLowerCase())).size!==state.playerIds.length||
   !Number.isSafeInteger(state.revision)||state.revision<1||
   !Number.isFinite(Date.parse(state.lastRenewalAt))||!Number.isFinite(Date.parse(state.nextRenewalAt))||
   Date.parse(state.nextRenewalAt)<=Date.parse(state.lastRenewalAt))
   throw Error('État du marché invalide');
  if(state.replacements!==undefined){
   const records=state.replacements;
   const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
   if(!records||typeof records!=='object'||Array.isArray(records))throw Error('Remplacements invalides');
   for(const [key,record] of Object.entries(records)){
    const parts=key.split(':');
    if(parts.length!==2||!parts.every(id=>uuid.test(id))||!record||record.raceId!==raceId||
     !['prepared','completed'].includes(record.status)||!uuid.test(record.playerId??'')||!uuid.test(record.generationId??'')||
     (record.status==='prepared'&&(!record.batch||record.batch.id!==record.generationId||record.batch.race!==raceId||
      !Array.isArray(record.batch.players)||record.batch.players.length!==1||record.batch.players[0].id!==record.playerId||
      record.batch.players[0].race_id!==raceId||record.batch.players[0].team_id!==null||record.batch.players[0].club_id!=null||
      record.receipt?.id!==record.generationId||record.receipt?.ids?.length!==1||record.receipt.ids[0]!==record.playerId))||
     (record.status==='completed'&&(Object.hasOwn(record,'batch')||Object.hasOwn(record,'receipt'))))
     throw Error('Remplacement invalide');
   }
  }
  return state;
 }
 return {
  directory,
  async readConfig(){const v=await read(join(directory,'config.json'));const config=validateMarketConfig(v??defaultMarketConfig);if(v?.periodChangedAt!==undefined){if(!Number.isFinite(v.periodChangedAt))throw Error('Date de configuration invalide');config.periodChangedAt=v.periodChangedAt;}return config;},
  async writeConfig(value){const config=validateMarketConfig(value);if(value.periodChangedAt!==undefined){if(!Number.isFinite(value.periodChangedAt))throw Error('Date de configuration invalide');config.periodChangedAt=value.periodChangedAt;}await write(join(directory,'config.json'),config);},
  async readRace(raceId){const v=await read(racePath(raceId));return v===null?null:validate(v,raceId);},
  async writeRace(raceId,state){await write(racePath(raceId),validate(state,raceId));}
 };
}
