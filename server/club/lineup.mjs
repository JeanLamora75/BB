import {createHash} from 'node:crypto';
import {validateSetup} from '../../dist/match/rules.js';
import {tacticalCatalog,catalogVersion} from './tactics.mjs';
import {defaultTactic} from '../../app/shared/tactics.mjs';
const modes=['offensive','defensive'];
const fail=(status)=>{throw Object.assign(Error('Composition invalide'),{status});};
const version=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
export function validateLineup(formation,players,mode){
 if(!formation||typeof formation!=='object'||!['starters,substitutes','starters,substitutes,tactic_id'].includes(Object.keys(formation).sort().join(','))||!Array.isArray(formation.starters)||!Array.isArray(formation.substitutes))fail(400);
 if(Object.hasOwn(formation,'tactic_id')&&!tacticalCatalog.tactics.some(t=>t.id===formation.tactic_id&&(!mode||t.mode===mode)))fail(400);
 const ids=players.filter(p=>p.status==='active').map(p=>p.id);
 if(ids.length>16)fail(400);
 const selected=formation.starters.map(p=>{
  if(!p||Object.keys(p).sort().join(',')!=='cell,player_id'||typeof p.player_id!=='string'||!Number.isInteger(p.cell))fail(400);
  return p.player_id;
 }).concat(formation.substitutes);
 if(selected.length!==ids.length||new Set(selected).size!==ids.length||selected.some(id=>!ids.includes(id)))fail(400);
 try{validateSetup(0,ids.length,formation.starters.map(p=>p.cell));}catch{fail(400);}
 return formation;
}
export function createLineupService(pool){
 async function read(account){
  const {rows:[row]}=await pool.query('SELECT c.id,c.lineup FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id WHERE m.account_id=$1 AND c.initialized_at IS NOT NULL',[account]);
  if(!row||!row.lineup)fail(409);
  const {rows:players}=await pool.query("SELECT id,first_name,last_name,position_id,status,injury_until FROM public.players WHERE club_id=$1 AND status='active' ORDER BY position_id,id",[row.id]);
  const lineup=Object.fromEntries(modes.map(mode=>{const f=row.lineup[mode];if(!f)fail(409);const tactic_id=Object.hasOwn(f,'tactic_id')?f.tactic_id:defaultTactic[mode];if(!tacticalCatalog.tactics.some(t=>t.id===tactic_id&&t.mode===mode))fail(409);return [mode,{...f,tactic_id}];}));
  return {lineup,players,version:version(row.lineup),catalog:tacticalCatalog,catalogVersion,rawLineup:row.lineup};
 }
 const publicRead=async account=>{const {rawLineup,...data}=await read(account);return data;};
 return {read:publicRead,async save(account,input){
  if(!modes.includes(input.mode))fail(400);
  const data=await read(account);
  if(input.version!==data.version)fail(409);
  const candidate=validateLineup(input.formation,data.players,input.mode);
  const formation={...candidate,tactic_id:Object.hasOwn(candidate,'tactic_id')?candidate.tactic_id:data.lineup[input.mode].tactic_id};
  const next={...data.lineup,[input.mode]:formation};
  const {rows:[r]}=await pool.query('SELECT bb_game.save_lineup($1,$2::jsonb,$3::jsonb) AS saved',[account,JSON.stringify(data.rawLineup),JSON.stringify(next)]);
  if(!r.saved)fail(409);
  return publicRead(account);
 }};
}
