import {createHash} from 'node:crypto';
import {validateSetup} from '../../dist/match/rules.js';
const modes=['offensive','defensive'];
const fail=(status)=>{throw Object.assign(Error('Composition invalide'),{status});};
const version=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex');
export function validateLineup(formation,players){
 if(!formation||typeof formation!=='object'||Object.keys(formation).sort().join(',')!=='starters,substitutes'||!Array.isArray(formation.starters)||!Array.isArray(formation.substitutes))fail(400);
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
  return {lineup:row.lineup,players,version:version(row.lineup)};
 }
 return {read,async save(account,input){
  if(!modes.includes(input.mode))fail(400);
  const data=await read(account);
  if(input.version!==data.version)fail(409);
  const formation=validateLineup(input.formation,data.players);
  const next={...data.lineup,[input.mode]:formation};
  const {rows:[r]}=await pool.query('SELECT bb_game.save_lineup($1,$2::jsonb,$3::jsonb) AS saved',[account,JSON.stringify(data.lineup),JSON.stringify(next)]);
  if(!r.saved)fail(409);
  return read(account);
 }};
}
