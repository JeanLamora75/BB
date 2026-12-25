import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import pg from 'pg';
import {defaultClubConfig} from '../server/club/config.mjs';
import { connectionOptions } from '../src/data-studio/database.mjs';
import { gameCredentials, createPool, localGameUrl } from '../server/persistence/postgres.mjs';

export async function migrateGameSchema(admin,secrets,target) {
  const runtime=gameCredentials(target,secrets);
  const role=runtime.user, database=runtime.database;
  const sql=await readFile(new URL('../server/persistence/migrations/001-auth.sql',import.meta.url),'utf8');
  const checksum=createHash('sha256').update(sql).digest('hex');
  const clubSql=await readFile(new URL('../server/persistence/migrations/002-club-config.sql',import.meta.url),'utf8');
  const clubChecksum=createHash('sha256').update(clubSql).digest('hex');
  const foundationSql=await readFile(new URL('../server/persistence/migrations/003-club-initialization.sql',import.meta.url),'utf8');
  const foundationChecksum=createHash('sha256').update(foundationSql).digest('hex');
  const lineupSql=await readFile(new URL('../server/persistence/migrations/004-club-lineup.sql',import.meta.url),'utf8');
  const lineupChecksum=createHash('sha256').update(lineupSql).digest('hex');
  const tacticsSql=await readFile(new URL('../server/persistence/migrations/005-club-tactics.sql',import.meta.url),'utf8');
  const tacticsChecksum=createHash('sha256').update(tacticsSql).digest('hex');
  const effectsSql=await readFile(new URL('../server/persistence/migrations/006-player-active-effects.sql',import.meta.url),'utf8');
  const effectsChecksum=createHash('sha256').update(effectsSql).digest('hex');
  const locksSql=await readFile(new URL('../server/persistence/migrations/007-training-locks.sql',import.meta.url),'utf8');
  const locksChecksum=createHash('sha256').update(locksSql).digest('hex');
  const settlementSql=await readFile(new URL('../server/persistence/migrations/008-training-settlement.sql',import.meta.url),'utf8');
  const settlementChecksum=createHash('sha256').update(settlementSql).digest('hex');
  const receiptsSql=await readFile(new URL('../server/persistence/migrations/009-club-command-receipts.sql',import.meta.url),'utf8');
  const receiptsChecksum=createHash('sha256').update(receiptsSql).digest('hex');
  const travelMigrations=await Promise.all(['010-club-travels.sql','011-travel-locks.sql','012-travel-settlement.sql','013-event-narrative.sql','014-event-narrative-settlement.sql','015-travel-presence.sql','016-travel-interruption.sql','017-travel-automatic.sql','018-travel-summary.sql','019-event-presentation-config.sql','020-event-illustration-catalog.sql','021-event-illustration-references.sql','022-world-population.sql','023-world-population-bot.sql','024-recruitment-settlement.sql','025-recruitment-obligations.sql','026-payroll-treasury.sql','027-payroll-settlement.sql','028-payroll-contracts.sql','029-payroll-monitor.sql','030-player-career-end.sql','031-player-career-command.sql','032-recruitment-active-only.sql','033-club-inventory.sql','034-player-equipment.sql','035-commerce-settlement.sql','036-item-description.sql','037-commerce-event-treasury.sql','038-tavern-settlement.sql','039-pending-place-event.sql','040-pending-event-guards.sql','041-pending-event-travel-guard.sql','042-place-event-cooldown.sql'].map(async(name,i)=>{
    const sql=await readFile(new URL('../server/persistence/migrations/'+name,import.meta.url),'utf8');
    return {version:10+i,sql,checksum:createHash('sha256').update(sql).digest('hex')};
  }));
  await admin.query('SELECT pg_advisory_lock(55433,3)');
  let db;
  try {
    const {rows:[owner]}=await admin.query("SELECT pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname=$1",[database]);
    if(owner?.owner!=='bb_owner') throw Error('Base BB incompatible');
    const {rows:[existing]}=await admin.query('SELECT rolcanlogin,rolsuper,rolcreatedb,rolcreaterole,rolreplication,rolbypassrls, EXISTS (SELECT 1 FROM pg_auth_members WHERE member=pg_roles.oid) AS memberships FROM pg_roles WHERE rolname=$1',[role]);
    if(existing && (!existing.rolcanlogin || ['rolsuper','rolcreatedb','rolcreaterole','rolreplication','rolbypassrls','memberships'].some(k=>existing[k]))) throw Error('Role APP03 incompatible');
    if(!existing) await admin.query(`CREATE ROLE ${role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD '${runtime.password}'`);
    await admin.query(`GRANT CONNECT ON DATABASE ${database} TO ${role}`);
    db=new pg.Client({...connectionOptions('owner',secrets),database});
    await db.connect();
    await db.query('BEGIN');
    try {
      const {rows:[state]}=await db.query("SELECT to_regnamespace('bb_game') AS schema, to_regclass('bb_game.migrations') AS history");
      if(state.schema && !state.history) throw Error('Collision schema APP03');
      if(!state.schema) {
        await db.query(sql);
        await db.query('CREATE TABLE bb_game.migrations(version integer PRIMARY KEY, checksum text NOT NULL)');
        await db.query('INSERT INTO bb_game.migrations VALUES (1,$1)',[checksum]);
      } else {
        const {rows}=await db.query('SELECT version,checksum FROM bb_game.migrations');
        if(!rows.some(r=>r.version===1&&r.checksum===checksum) || rows.some(r=>!((r.version===1&&r.checksum===checksum)||(r.version===2&&r.checksum===clubChecksum)||(r.version===3&&r.checksum===foundationChecksum)||(r.version===4&&r.checksum===lineupChecksum)||(r.version===5&&r.checksum===tacticsChecksum)||(r.version===6&&r.checksum===effectsChecksum)||(r.version===7&&r.checksum===locksChecksum)||(r.version===8&&r.checksum===settlementChecksum)||(r.version===9&&r.checksum===receiptsChecksum)||travelMigrations.some(m=>m.version===r.version&&m.checksum===r.checksum)))) throw Error('Historique APP03 incompatible');
      }
      const {rows:clubHistory}=await db.query('SELECT checksum FROM bb_game.migrations WHERE version=2');
      if(!clubHistory.length){
        await db.query(clubSql);
        await db.query('INSERT INTO bb_game.club_initialization_config(parameters) VALUES ($1)',[JSON.stringify(defaultClubConfig())]);
        await db.query('INSERT INTO bb_game.migrations VALUES (2,$1)',[clubChecksum]);
      }
      const studioRole=target==='app'?'bb_app':'bb_test';
      await db.query(`GRANT USAGE ON SCHEMA bb_game TO ${studioRole};
        GRANT SELECT, UPDATE(parameters,modified_at) ON bb_game.club_initialization_config TO ${studioRole};
        GRANT SELECT ON bb_game.club_initialization_config TO ${role}`);
      await db.query(`GRANT USAGE ON SCHEMA bb_game TO ${role};
        GRANT SELECT, INSERT, UPDATE, DELETE ON bb_game.accounts, bb_game.sessions, bb_game.password_reset_tokens TO ${role};
        GRANT SELECT ON bb_game.managers, bb_game.clubs TO ${role}`);
      const {rows:[foundation]}=await db.query("SELECT to_regclass('public.players') IS NOT NULL AND to_regclass('public.destinations') IS NOT NULL AS ready, EXISTS(SELECT 1 FROM bb_game.migrations WHERE version=3) AS migrated");
      if(foundation.ready){
        if(!foundation.migrated){await db.query(foundationSql);await db.query('INSERT INTO bb_game.migrations VALUES (3,$1)',[foundationChecksum]);}
        const {rows:lineupHistory}=await db.query('SELECT version FROM bb_game.migrations WHERE version=4');
        if(!lineupHistory.length){await db.query(lineupSql);await db.query('INSERT INTO bb_game.migrations VALUES (4,$1)',[lineupChecksum]);}
        const {rows:tacticsHistory}=await db.query('SELECT version FROM bb_game.migrations WHERE version=5');
        if(!tacticsHistory.length){await db.query(tacticsSql);await db.query('INSERT INTO bb_game.migrations VALUES (5,$1)',[tacticsChecksum]);}
        const {rows:effectsHistory}=await db.query('SELECT version FROM bb_game.migrations WHERE version=6');
        if(!effectsHistory.length){await db.query(effectsSql);await db.query('INSERT INTO bb_game.migrations VALUES (6,$1)',[effectsChecksum]);}
        const {rows:locksHistory}=await db.query('SELECT version FROM bb_game.migrations WHERE version=7');
        if(!locksHistory.length){await db.query(locksSql);await db.query('INSERT INTO bb_game.migrations VALUES (7,$1)',[locksChecksum]);}
        const {rows:settlementHistory}=await db.query('SELECT version FROM bb_game.migrations WHERE version=8');
        if(!settlementHistory.length){await db.query(settlementSql);await db.query('INSERT INTO bb_game.migrations VALUES (8,$1)',[settlementChecksum]);}
        const {rows:receiptsHistory}=await db.query('SELECT version FROM bb_game.migrations WHERE version=9');
        if(!receiptsHistory.length){await db.query(receiptsSql);await db.query('INSERT INTO bb_game.migrations VALUES (9,$1)',[receiptsChecksum]);}
        // Existing local databases may reach APP03 before the Data Studio schema refresh.
        await db.query(`ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS name_key text;
          ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS description_key text;
          ALTER TABLE public.outcomes ADD COLUMN IF NOT EXISTS availability_condition_code text REFERENCES public.conditions(code);
          ALTER TABLE public.resolutions DROP CONSTRAINT IF EXISTS resolutions_method_check;
          ALTER TABLE public.resolutions ADD CONSTRAINT resolutions_method_check CHECK (method IN ('dice','weighted','fixed','choice'))`);
        for(const m of travelMigrations){
          const {rows}=await db.query('SELECT version FROM bb_game.migrations WHERE version=$1',[m.version]);
          if(!rows.length){await db.query(m.sql);await db.query('INSERT INTO bb_game.migrations VALUES ($1,$2)',[m.version,m.checksum]);}
        }
        await db.query(`REVOKE ALL ON bb_game.club_travels FROM ${role};
          GRANT EXECUTE ON FUNCTION bb_game.lock_travel_club(uuid),bb_game.lock_travel_roster(uuid),bb_game.lock_pending_travel(uuid),bb_game.start_club_travel(uuid,uuid,text,jsonb,jsonb),bb_game.settle_club_travel(uuid,uuid,integer,jsonb,integer,jsonb,jsonb),bb_game.refresh_travel_presence(uuid,uuid),bb_game.list_interrupted_travels(integer),bb_game.claim_automatic_travel(uuid,uuid,integer),bb_game.read_unacknowledged_travel(uuid),bb_game.acknowledge_travel_summary(uuid,uuid) TO ${role};
          GRANT SELECT(name_key) ON public.destinations TO ${role};
          GRANT SELECT(name_key,description_key,availability_condition_code,narrative_mode,illustration_code) ON public.outcomes TO ${role}`);
        await db.query(`GRANT SELECT(id,manager_id,race_id,home_destination_id,initialized_at,name) ON bb_game.clubs TO ${studioRole}; GRANT SELECT(identity) ON bb_game.club_initializations TO ${studioRole}; GRANT SELECT(command_receipts) ON bb_game.clubs TO ${studioRole}; GRANT EXECUTE ON FUNCTION bb_game.end_player_career(uuid,text,timestamptz),bb_game.create_population_bot(jsonb,text,numeric,numeric) TO ${studioRole}`);
        // ENT08: read-only configuration access; settlement remains disabled.
        await db.query(`GRANT SELECT ON public.event_illustrations TO ${role};
          GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_illustrations TO ${target==='app'?'bb_app':'bb_test'};
          GRANT SELECT(code,trigger_code,condition_code,resolution_code,probability,cooldown_days,name_key,presentation_mode,opening_title_key,opening_description_key,opening_illustration_code,closing_title_key,closing_description_key,closing_illustration_code) ON public.events TO ${role};
          GRANT SELECT(code,type) ON public.triggers TO ${role};
          GRANT SELECT(code,target,metric,operator,value,archived) ON public.conditions TO ${role};
          GRANT SELECT(event_code,phase,effect_code,sort_order) ON public.event_effects TO ${role};
          GRANT SELECT(code,method,dice_sides,automatic_choice_code) ON public.resolutions TO ${role};
          GRANT SELECT(code,face,weight,sort_order,next_resolution_code,resolution_code) ON public.outcomes TO ${role};
          GRANT SELECT(outcome_code,effect_code,sort_order) ON public.outcome_effects TO ${role};
          REVOKE SELECT ON public.effects FROM ${role};
          GRANT SELECT(code,type,target,metric,reference_code,value,modality,duration,duration_condition_code,archived) ON public.effects TO ${role}`);
        await db.query(`GRANT EXECUTE ON FUNCTION bb_game.lock_training_club(uuid),bb_game.lock_training_player(uuid,uuid),bb_game.persist_training(uuid,uuid,jsonb),bb_game.read_command_receipt(uuid,uuid),bb_game.record_command_receipt(uuid,uuid,text,jsonb) TO ${role}`);
        await db.query(`GRANT EXECUTE ON FUNCTION bb_game.list_due_payroll(integer),bb_game.settle_payroll(uuid,numeric,numeric,integer) TO ${role}; GRANT EXECUTE ON FUNCTION bb_game.save_lineup(uuid,jsonb,jsonb) TO ${role}; GRANT EXECUTE ON FUNCTION bb_game.settle_recruitment(uuid,uuid,text,integer,numeric,numeric) TO ${role}; GRANT EXECUTE ON FUNCTION bb_game.settle_item_purchase(uuid,text,integer,integer),bb_game.settle_commerce_event_treasury(uuid,integer),bb_game.settle_tavern_service(uuid,text,integer,integer,jsonb),bb_game.lock_pending_event(uuid),bb_game.save_pending_event(uuid,uuid,integer,jsonb),bb_game.last_place_event_occurrences(uuid,text[]) TO ${role}; GRANT EXECUTE ON FUNCTION bb_game.list_recruitment_obligations(text) TO ${role}, ${target==='app'?'bb_app':'bb_test'}`);
        await db.query(`ALTER TABLE public.places ADD COLUMN IF NOT EXISTS icon_code text CHECK (icon_code IN ('stadium','tavern','shop','blacksmith','apothecary','inn','fallback'))`);
        await db.query(`ALTER TABLE public.destinations ADD COLUMN IF NOT EXISTS panorama_code text CHECK (panorama_code IN ('mountain','fortified','forest','port','plains','desert','fallback'))`);
        await db.query(`GRANT USAGE ON SCHEMA public TO ${role};
          GRANT SELECT(id,american_name,category,panorama_code) ON public.destinations TO ${role};
          GRANT SELECT(id,destination_id,name_key,place_type_code,icon_code) ON public.places TO ${role};
          GRANT SELECT(template_code,description_key,illustration_file,parameters) ON public.places TO ${role};
          GRANT SELECT(code,parameters) ON public.place_templates TO ${role};
          GRANT SELECT(place_id,template_code,item_code,selection_weight,price_modifier) ON public.place_items TO ${role};
          GRANT SELECT(place_id,template_code,event_code,context_code,selection_mode,selection_weight,probability_override) ON public.place_events TO ${role};
          GRANT SELECT(code,name_key,description_key,kind,price,icon_file,illustration_file) ON public.items TO ${role};
          GRANT SELECT(id,first_name,last_name,race_id,position_id,ma,st,ag,av,club_id,team_id,injury_until,age,reputation,fatigue,morale,salary,status,profile_id,skills,xp,matches_played,touchdowns,completions,interceptions,casualties,mvp_awards,active_effects,nickname,gender,portrait_path,portrait_config,progression,value,knockouts,kills,catches,ejections,niggling_injuries,injury_code) ON public.players TO ${role};
          GRANT SELECT, INSERT, UPDATE(state,diagnostic,updated_at,draft,proofs) ON bb_game.club_initializations TO ${role};
          GRANT EXECUTE ON FUNCTION bb_game.complete_club_initialization(uuid,numeric,numeric) TO ${role}`);
      }
      await db.query('COMMIT');
    } catch(e) {await db.query('ROLLBACK');throw e;}
    const {pool}=await createPool(target,'runtime',localGameUrl(target,secrets));
    await pool.end();
  } finally {if(db) await db.end();await admin.query('SELECT pg_advisory_unlock(55433,3)');}
}
