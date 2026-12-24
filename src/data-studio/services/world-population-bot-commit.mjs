import {loadPayrollConfig} from '../../player-lifecycle/payroll-config.mjs';
import {createHash} from 'node:crypto';
import {finalizeBotPortraits} from './world-population-bot-portraits.mjs';
import {normalizeName} from './world-population-names.mjs';
import {loadLocalization} from './localization.mjs';
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export function botRequestHash(club){const {excluded,locked,portraitStatus,proofs,localityName,...draft}=club;return createHash('sha256').update(JSON.stringify(canonical(draft))).digest('hex');}
const conflict=message=>{throw Object.assign(Error(message),{status:409});};
export async function commitPopulationBot(db,club,{finalize=finalizeBotPortraits,loadConfig=loadPayrollConfig}={}){
 if(club.excluded||club.managerId!==null||!normalizeName(club.name??''))conflict('Club BOT invalide');
 const hash=botRequestHash(club);
 const replay=async c=>{const {rows}=await c.query("SELECT manager_id,command_receipts->'population'->>'request_hash' AS hash FROM bb_game.clubs WHERE id=$1",[club.clubId]);if(!rows.length)return false;if(rows[0].manager_id!==null||rows[0].hash!==hash)conflict('Identifiant club déjà utilisé');return true;};
 if(await replay(db))return {id:club.clubId,replayed:true};
 const verified=await finalize(db,club);
 return db.transaction(async c=>{
  await c.query('SELECT pg_advisory_xact_lock(55433,403)');
  await c.query('SELECT pg_advisory_xact_lock(55433,402)');
  if(await replay(c))return {id:club.clubId,replayed:true};
  const [clubs,places,bundle]=await Promise.all([c.query("SELECT name FROM bb_game.clubs UNION SELECT identity->>'name' FROM bb_game.club_initializations WHERE identity->>'name' IS NOT NULL"),c.query('SELECT name_key FROM public.places'),loadLocalization()]);
  const key=normalizeName(club.name),en=bundle.catalogs.get('en');
  if(places.rows.some(r=>typeof en.get(r.name_key)!=='string'))conflict('Noms anglais existants non résolus');
  if(clubs.rows.some(r=>normalizeName(r.name)===key)||places.rows.some(r=>normalizeName(en.get(r.name_key))===key))conflict('Nom déjà utilisé');
  const cfg=await loadConfig();
  await c.query('SELECT bb_game.create_population_bot($1::jsonb,$2,$3,$4)',[JSON.stringify(verified),hash,cfg.salaryRatePercent,cfg.maxReputationBonusPercent]);
  return {id:club.clubId,replayed:false};
 });
}
