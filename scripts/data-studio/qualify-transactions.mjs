import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDatabase} from '../../src/data-studio/database.mjs';
import {prepareCluster} from './postgres-config.mjs';
import {createPostgresRuntime} from './postgres-runtime.mjs';
import {seedFixture} from './transaction-fixture.mjs';
let db;
const code=(p,n)=>p+'_'+n;
try {
  const args=process.argv.slice(2);
  if(args.length!==0&&!(args.length===2&&args[0]==='--verify'&&/^tr_[a-f0-9]{32}$/.test(args[1])))throw Error('usage');
  await prepareCluster({verifyOnly:true});
  await createPostgresRuntime().resume();
  db=await createDatabase('test');
  assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
  const boot=async()=>String((await db.query('SELECT pg_postmaster_start_time()::text AS started')).rows[0].started);
  if(args.length){
    const p=args[1];
    const {rows}=await db.query("SELECT t.treasury,c.health,i.quantity,t.code, n.message_key, f.initial_outcome_code, f.equipped_character_id, o.settled,o.reward_paid,o.progress FROM public.sim_teams t JOIN public.sim_characters c ON c.team_id=t.id JOIN public.sim_inventory i ON i.team_id=t.id JOIN public.sim_event_occurrences e ON e.character_id=c.id JOIN public.sim_notifications n ON n.occurrence_id=e.id JOIN public.sim_item_instances f ON f.team_id=t.id JOIN public.active_objectives o ON o.team_id=t.id WHERE t.code=$1 AND c.code=$2 AND i.item_code=$3 AND e.occurrence_key=$4",[code(p,'team'),code(p,'character'),code(p,'potion'),code(p,'occurrence')]);
    assert.equal(rows.length,1);const r=rows[0];assert.equal(r.treasury,2500);assert.equal(r.health,60);assert.equal(r.quantity,0);assert.equal(r.initial_outcome_code,code(p,'talisman_6'));assert.ok(r.equipped_character_id);assert.equal(r.settled,true);assert.equal(r.reward_paid,1500);assert.equal(r.progress,2);
    const started=r.message_key.slice('test.persistence:'.length);assert.ok(r.message_key.startsWith('test.persistence:'));assert.notEqual(await boot(),started,'restart not observed');
    console.log('[TR07] Persistance apres redemarrage : OK '+p);
  }else{
    const p='tr_'+randomUUID().replaceAll('-','');
    const f=await db.transaction(c=>seedFixture(c,p));
    console.log('[TR08] Fixtures Q01-Q04 : OK '+p);
    const q=(s,v)=>db.query(s,v);
    const reject=async(work,expected)=>assert.rejects(db.transaction(work),e=>e.code===expected);
    await reject(c=>c.query('UPDATE public.sim_characters SET health=101 WHERE id=$1',[f.character]),'23514');
    await reject(c=>c.query('DELETE FROM public.resolutions WHERE code=$1',[code(p,'potion')]),'23503');
    console.log('[TR02] CHECK et FK : OK');
    await assert.rejects(db.transaction(async c=>{await c.query('UPDATE public.sim_teams SET treasury=123 WHERE id=$1',[f.team]);throw Error('rollback-test');}),/rollback-test/);
    assert.equal((await q('SELECT treasury FROM public.sim_teams WHERE id=$1',[f.team])).rows[0].treasury,1000);
    console.log('[TR01/TR03/TR04] Transaction et rollback : OK');
    const consume=()=>db.transaction(async c=>{const r=await c.query('UPDATE public.sim_inventory SET quantity=quantity-1 WHERE team_id=$1 AND item_code=$2 AND quantity>0 RETURNING quantity',[f.team,code(p,'potion')]);return r.rowCount;});
    const result=await Promise.all([consume(),consume(),consume()]);
    assert.equal(result.reduce((a,b)=>a+b,0),2);
    assert.equal((await q('SELECT quantity FROM public.sim_inventory WHERE team_id=$1 AND item_code=$2',[f.team,code(p,'potion')])).rows[0].quantity,0);
    console.log('[TR06] Stock concurrent : OK');
    const started=await boot();
    const occurrence=()=>db.transaction(async c=>{
      const r=await c.query("INSERT INTO public.sim_event_occurrences(event_code,character_id,occurrence_key,occurred_on,outcome_code,applied) VALUES($1,$2,$3,CURRENT_DATE,$4,true) ON CONFLICT(occurrence_key) DO NOTHING RETURNING id",[code(p,'event'),f.character,code(p,'occurrence'),code(p,'brawl_1')]);
      if(!r.rowCount)return false;
      await c.query('UPDATE public.sim_characters SET health=health-40 WHERE id=$1',[f.character]);
      await c.query('INSERT INTO public.sim_notifications(occurrence_id,message_key) VALUES($1,$2)',[r.rows[0].id,'test.persistence:'+started]);
      return true;
    });
    assert.equal((await Promise.all([occurrence(),occurrence()])).filter(Boolean).length,1);
    await db.transaction(async c=>{
      await c.query('UPDATE public.sim_item_instances SET initial_outcome_code=$1,equipped_character_id=$2 WHERE id=$3',[code(p,'talisman_6'),f.character,f.item]);
      for(const key of ['a','b','a']){
        const fact=await c.query("INSERT INTO public.sim_match_facts(match_id,fact_key,metric,amount,homologated) VALUES($1,$2,'opponent_deaths',1,true) ON CONFLICT(match_id,fact_key) DO NOTHING RETURNING id",[f.match,key]);
        if(fact.rowCount){await c.query('INSERT INTO public.sim_objective_contributions VALUES($1,$2,$3)',[f.objective,f.match,fact.rows[0].id]);await c.query('UPDATE public.active_objectives SET progress=progress+1 WHERE id=$1',[f.objective]);}
      }
    });
    const settle=()=>db.transaction(async c=>{
      const r=await c.query('UPDATE public.active_objectives SET settled=true,reward_paid=1500 WHERE id=$1 AND NOT settled AND progress=2 RETURNING team_id',[f.objective]);
      if(r.rowCount)await c.query('UPDATE public.sim_teams SET treasury=treasury+1500 WHERE id=$1',[f.team]);
      return r.rowCount;
    });
    assert.equal((await Promise.all([settle(),settle()])).reduce((a,b)=>a+b,0),1);
    assert.equal((await q('SELECT treasury FROM public.sim_teams WHERE id=$1',[f.team])).rows[0].treasury,2500);
    console.log('[TR05] Occurrence, contribution et paiement uniques : OK');
    console.log('[BB-TR] Phase 1 OK. Redemarrer PostgreSQL puis :');
    console.log('node scripts/data-studio/qualify-transactions.mjs --verify '+p);
  }
}catch(e){console.error('[BB-TR] Echec : '+(/^[A-Z0-9_]{3,30}$/.test(e?.code??'')?e.code:'controle non confirme'));process.exitCode=1;}finally{if(db)await db.close();}
