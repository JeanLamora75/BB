import assert from 'node:assert/strict';
import {createDatabase} from '../../src/data-studio/database.mjs';
const db=await createDatabase('test');
const id='obj_40586c82eb064f91aa85e5978d638b03';
try{
 assert.deepEqual(await db.check(),{role:'bb_test',database:'bb_test'});
 await db.transaction(async c=>{
  const {rows}=await c.query('SELECT code,sponsor_code,metric,scope,reward_policy FROM public.objectives WHERE code=$1 FOR UPDATE',[id]);
  assert.equal(rows.length,1);const o=rows[0];
  assert.equal(o.sponsor_code,'spo_8ca1387329ce4f389a53aa6bc56db6d8');assert.equal(o.scope,'match');assert.equal(o.reward_policy,'best_tier');
  const rewards=(await c.query('SELECT r.threshold,e.code,e.type,e.target,e.value FROM public.objective_rewards r JOIN public.effects e ON e.code=r.effect_code WHERE r.objective_code=$1 ORDER BY r.threshold,r.sort_order',[id])).rows;
  assert.equal(rewards.length,2);
  assert.deepEqual(rewards.map(r=>[r.threshold,r.code,r.type,r.target,r.value]),[[1,'lab_1db9dd403a224ff89ce10907488f26c6_reward_1','treasury_delta','team',500],[2,'lab_1776f6edf16846ce863d3dc06caca5c5_reward_2','treasury_delta','team',1500]]);
  if(o.metric==='opponent_deaths')return;
  assert.equal(o.metric,'Morts adverses homologuées');
  const result=await c.query('UPDATE public.objectives SET metric=$1 WHERE code=$2 AND metric=$3 RETURNING code',['opponent_deaths',id,o.metric]);assert.equal(result.rowCount,1);
 });console.log('[R05] metrique corrigee : OK (bb_test uniquement)');
}catch(e){console.error('[R05] ECHEC : '+e.message);process.exitCode=1;}finally{await db.close();}
