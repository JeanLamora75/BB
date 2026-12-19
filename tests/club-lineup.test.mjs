import test from 'node:test';
import assert from 'node:assert/strict';
import {validateLineup,createLineupService} from '../server/club/lineup.mjs';
const players=Array.from({length:16},(_,i)=>({id:'player-'+i,status:'active'}));
const cells=[142,194,246,88,296,140,244,86,294,190,186];
const formation={tactic_id:'off_balanced',starters:cells.map((cell,i)=>({cell,player_id:players[i].id})),substitutes:players.slice(11).map(p=>p.id)};
test('valid setup, reserves order retained',()=>assert.deepEqual(validateLineup(formation,players),formation));
test('invalid count, duplicate, foreign player and placement',()=>{
 for(const patch of [
 {starters:formation.starters.slice(0,7),substitutes:players.slice(7).map(p=>p.id)},
 {starters:[...formation.starters,{cell:188,player_id:players[11].id}],substitutes:players.slice(12).map(p=>p.id)},
 {substitutes:[...formation.substitutes.slice(1),formation.substitutes[1]]},
 {substitutes:[...formation.substitutes.slice(1),'foreign']},
 {starters:formation.starters.map((p,i)=>i===0?{...p,cell:13}:p)},
 {starters:formation.starters.map((p,i)=>i===0?{...p,cell:formation.starters[1].cell}:p)}
 ])assert.throws(()=>validateLineup({...formation,...patch},players),{status:400});
});
test('lineups of 8 to 11 starters are valid, including for a reduced roster',()=>{
 for(let count=8;count<=11;count++){
  const starters=formation.starters.slice(0,count);
  assert.doesNotThrow(()=>validateLineup({starters,substitutes:players.slice(count).map(p=>p.id)},players));
  assert.doesNotThrow(()=>validateLineup({starters,substitutes:[]},players.slice(0,count)));
 }
 assert.throws(()=>validateLineup({starters:formation.starters.slice(0,7),substitutes:[]},players.slice(0,7)),{status:400});
});
test('save only selected mode and reject stale edit',async()=>{
 let lineup={offensive:structuredClone(formation),defensive:{...structuredClone(formation),tactic_id:'def_wall'}};
 const pool={query:async(sql,args)=>{
  if(sql.includes('SELECT c.id'))return {rows:[{id:'club',lineup}]};
  if(sql.includes('FROM public.players'))return {rows:players};
  if(sql.includes('save_lineup')){assert.equal(args[0],'account');assert.deepEqual(JSON.parse(args[1]),lineup);lineup=JSON.parse(args[2]);return {rows:[{saved:true}]};}
  throw Error(sql);
 }};
 const service=createLineupService(pool),first=await service.read('account');
 const next={...formation,substitutes:[...formation.substitutes].reverse()};
 await service.save('account',{mode:'offensive',version:first.version,formation:next});
 assert.deepEqual(lineup.offensive,next);assert.deepEqual(lineup.defensive,{...formation,tactic_id:'def_wall'});
 await assert.rejects(service.save('account',{mode:'defensive',version:first.version,formation:next}),{status:409});
});
