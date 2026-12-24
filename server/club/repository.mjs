import {loadPayrollConfig} from '../../src/player-lifecycle/payroll-config.mjs';
import {effectivePlayer,hasActiveTrainingBonus} from './active-effects.mjs';
import {readClubConfig} from './config.mjs';
const fail=(message,status)=>{throw Object.assign(Error(message),{status});};
// All request rows are scoped by the caller's authenticated account, never by client IDs.
export function postgresClubRepository(pool,connection=pool,{loadConfig=loadPayrollConfig}={}){
 const query=(sql,args)=>connection.query(sql,args);
 const job=async account=>(await query('SELECT * FROM bb_game.club_initializations WHERE account_id=$1',[account])).rows[0]??null;
 return {db:connection,get:job,
  async usedClubNames(){return (await query("SELECT name FROM bb_game.clubs UNION SELECT identity->>'name' AS name FROM bb_game.club_initializations WHERE identity->>'name' IS NOT NULL")).rows.map(row=>row.name);},
  async config(){return (await readClubConfig(connection)).parameters;},
  async destinations(){return (await query("SELECT id,american_name AS label,category FROM public.destinations ORDER BY american_name,id")).rows;},
  async club(account){const {rows:[row]}=await query(`SELECT c.id,c.name,c.short_name,c.race_id,c.home_destination_id,c.current_destination_id,c.banner_config,c.primary_color,c.secondary_color,c.treasury,c.initialized_at,m.name AS manager_name,d.american_name AS village FROM bb_game.clubs c JOIN bb_game.managers m ON m.id=c.manager_id LEFT JOIN public.destinations d ON d.id=c.home_destination_id WHERE m.account_id=$1 AND c.initialized_at IS NOT NULL`,[account]);
   if(!row)return null;return {...row,players:(await query('SELECT id,first_name,last_name,race_id,position_id,ma,st,ag,av,age,reputation,fatigue,morale,salary,status,profile_id,skills,xp,matches_played,touchdowns,completions,interceptions,casualties,mvp_awards,active_effects,injury_until FROM public.players WHERE club_id=$1 AND status=\'active\' ORDER BY position_id,id',[row.id])).rows.map(p=>({...effectivePlayer(p),has_active_training_bonus:hasActiveTrainingBonus(p)}))};
  },
  async portraitContext(account,id){
   const {rows:[row]}=await query(`SELECT p.position_id AS position,c.primary_color AS team_primary,c.secondary_color AS team_secondary FROM public.players p JOIN bb_game.clubs c ON c.id=p.club_id JOIN bb_game.managers m ON m.id=c.manager_id WHERE m.account_id=$1 AND c.initialized_at IS NOT NULL AND p.id=$2`,[account,id]);
   return row??null;
  },
  async reserve(account,v){await query(`INSERT INTO bb_game.club_initializations(id,account_id,manager_name,race_id,destination_id,config,composition,identity) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(account_id) DO NOTHING`,[v.id,account,v.managerName,v.race,v.destinationId,JSON.stringify(v.config),JSON.stringify(v.composition),JSON.stringify(v.identity)]);return job(account);},
  async state(account,state,diagnostic=null){await query("UPDATE bb_game.club_initializations SET state=$2,diagnostic=$3,updated_at=now() WHERE account_id=$1 AND state<>'completed'",[account,state,diagnostic]);},
  async draft(account,draft){await query("UPDATE bb_game.club_initializations SET draft=$2,updated_at=now() WHERE account_id=$1 AND state='generating'",[account,JSON.stringify(draft)]);},
  async proofs(account,proofs){await query("UPDATE bb_game.club_initializations SET proofs=$2,updated_at=now() WHERE account_id=$1 AND state='generating'",[account,JSON.stringify(proofs)]);},
  async complete(account){const cfg=await loadConfig();await query('SELECT bb_game.complete_club_initialization($1,$2,$3)',[account,cfg.salaryRatePercent,cfg.maxReputationBonusPercent]);},
  async exclusive(fn){
   const client=await pool.connect();let locked=false,discard=false;
   try{const {rows:[row]}=await client.query('SELECT pg_try_advisory_lock(55433,402) AS acquired');locked=row.acquired;if(!locked)fail('Une génération est déjà en cours. Réessayer.',409);return await fn(postgresClubRepository(pool,client));}
   finally{if(locked)try{await client.query('SELECT pg_advisory_unlock(55433,402)');}catch{discard=true;}client.release(discard);}
  }
 };
}
