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
  return state;
 }
 return {
  directory,
  async readConfig(){const v=await read(join(directory,'config.json'));return validateMarketConfig(v??defaultMarketConfig);},
  async writeConfig(value){await write(join(directory,'config.json'),validateMarketConfig(value));},
  async readRace(raceId){const v=await read(racePath(raceId));return v===null?null:validate(v,raceId);},
  async writeRace(raceId,state){await write(racePath(raceId),validate(state,raceId));}
 };
}
