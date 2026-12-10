import assert from 'node:assert/strict';
import {createDatabase} from '../../src/data-studio/database.mjs';
const db=await createDatabase('test');
try{
 assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 await db.transaction(async c=>{
  await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
  const one=async(sql,args)=>{const {rows}=await c.query(sql,args);assert.equal(rows.length,1,'Enregistrement absent ou ambigu');return rows[0];};
  const u='uiq_fa6b89e388b7',l='lab_1db9dd403a224ff89ce10907488f26c6';
  const e=await one('SELECT trigger_code,condition_code,resolution_code,probability::float8 AS probability,cooldown_days,name_key FROM public.events WHERE code=$1',[u+'_event']);
  assert.deepEqual(e,{trigger_code:l+'_daily',condition_code:l+'_eligible',resolution_code:l+'_brawl',probability:.05,cooldown_days:7,name_key:'events.'+u+'_event.name'});
  for(const [suffix,kind,price] of [['potion','consumable',100],['talisman','equipment',0]]){
   const item=await one('SELECT kind,price,resolution_code,name_key FROM public.items WHERE code=$1',[u+'_'+suffix]);
   assert.deepEqual(item,{kind,price,resolution_code:l+'_'+suffix,name_key:'items.'+u+'_'+suffix+'.name'});
  }
  console.log('[R05] evenement et deux objets : OK');
  // Match the observed business configuration, not JSON property order or a
  // manually transcribed full fixture ID. Keep uniqueness and exact reward values.
  const candidates=(await c.query("SELECT o.code,o.name_key,o.sponsor_code,s.name_key AS sponsor_key,o.metric,o.scope,o.reward_policy,o.created_at FROM public.objectives o LEFT JOIN public.sponsors s ON s.code=o.sponsor_code WHERE o.created_at IS NOT NULL OR o.code ~ '^obj_[a-f0-9]{32}")).rows;
  const matches=[];
  for(const o of candidates){
   const {rows}=await c.query('SELECT r.threshold,e.code,e.type,e.target,e.value FROM public.objective_rewards r JOIN public.effects e ON e.code=r.effect_code WHERE r.objective_code=$1 ORDER BY r.threshold,r.sort_order',[o.code]);
   const keysOk=o.name_key==='objectives.'+o.code+'.name'&&o.sponsor_key==='sponsors.'+o.sponsor_code+'.name';
   const rewardOk=rows.length===2&&rows.every((r,i)=>r.threshold===i+1&&r.type==='treasury_delta'&&r.target==='team'&&r.value===[500,1500][i])&&rows[0].code===l+'_reward_1'&&/^lab_1776f6ed[a-f0-9]{24}_reward_2$/.test(rows[1].code);
   const businessOk=o.metric==='opponent_deaths'&&o.scope==='match'&&o.reward_policy==='best_tier'&&o.sponsor_code!==null&&o.created_at!==null;
   if(keysOk&&rewardOk&&businessOk)matches.push(o);
   else console.log('[R05] candidat non retenu : '+JSON.stringify({code:o.code,name_key:o.name_key,sponsor_code:o.sponsor_code,sponsor_key:o.sponsor_key,created_at:o.created_at,metric:o.metric,scope:o.scope,reward_policy:o.reward_policy,keysOk,rewardOk,businessOk,rewards:rows}));
  }
  console.log('[R05] candidats : '+candidates.length+' ; correspondances : '+matches.length);
  assert.equal(matches.length,1,'Objectif de qualification absent ou ambigu');
  console.log('[R05] sponsor et objectif : OK '+matches[0].sponsor_code+' / '+matches[0].code);
  console.log('[R05] paliers 500 et 1500 : OK');
 });console.log('[R05] persistance : OK (lecture seule)');
}catch(e){console.error('[R05] ECHEC : '+e.message);process.exitCode=1;}finally{await db.close();}
 ORDER BY o.created_at DESC NULLS LAST LIMIT 100")).rows;
  const matches=[];
  for(const o of candidates){
   const {rows}=await c.query('SELECT r.threshold,e.code,e.type,e.target,e.value FROM public.objective_rewards r JOIN public.effects e ON e.code=r.effect_code WHERE r.objective_code=$1 ORDER BY r.threshold,r.sort_order',[o.code]);
   const keysOk=o.name_key==='objectives.'+o.code+'.name'&&o.sponsor_key==='sponsors.'+o.sponsor_code+'.name';
   const rewardOk=rows.length===2&&rows.every((r,i)=>r.threshold===i+1&&r.type==='treasury_delta'&&r.target==='team'&&r.value===[500,1500][i])&&rows[0].code===l+'_reward_1'&&/^lab_1776f6ed[a-f0-9]{24}_reward_2$/.test(rows[1].code);
   if(keysOk&&rewardOk)matches.push(o);
   else console.log('[R05] candidat non retenu : '+JSON.stringify({code:o.code,name_key:o.name_key,sponsor_code:o.sponsor_code,sponsor_key:o.sponsor_key,created_at:o.created_at,keysOk,rewardOk,rewards:rows}));
  }
  console.log('[R05] candidats : '+candidates.length+' ; correspondances : '+matches.length);
  assert.equal(matches.length,1,'Objectif de qualification absent ou ambigu');
  console.log('[R05] sponsor et objectif : OK '+matches[0].sponsor_code+' / '+matches[0].code);
  console.log('[R05] paliers 500 et 1500 : OK');
 });console.log('[R05] persistance : OK (lecture seule)');
}catch(e){console.error('[R05] ECHEC : '+e.message);process.exitCode=1;}finally{await db.close();}
