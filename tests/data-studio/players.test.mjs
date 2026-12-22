import test from 'node:test';import assert from 'node:assert/strict';import {playerCatalog,validatePlayer,listPlayers} from '../../src/data-studio/services/players.mjs';
const catalog=await playerCatalog();
const valid={first_name:'Éric',race_id:'human',position_id:'lineman',gender:'male',age:24,ma:6,st:3,ag:3,av:8,value:0};
test('minimal creation and nullable values',()=>{assert.deepEqual(validatePlayer(valid,catalog,{create:true}),valid);assert.deepEqual(validatePlayer({salary:null,morale:-1,skills:[]},catalog),{salary:null,morale:-1,skills:[]});});
test('reject invalid inputs and locked fields',()=>{for(const p of [{age:0},{value:-1},{ma:1.2},{race_id:'unknown'},{skills:['Block','Block']},{skills:['unknown']},{team_id:null},{id:'x'},{status:'deleted'},{portrait_config:[]}])assert.throws(()=>validatePlayer(p,catalog));assert.throws(()=>validatePlayer({},catalog,{create:true}));});

function listFixture(linked=true){
 const calls=[];
 const db={query:async(sql,args=[])=>{
  calls.push({sql,args:[...args]});
  if(sql.includes('information_schema.columns'))return {rows:[{linked}]};
  if(sql.startsWith('SELECT count'))return {rows:[{total:1,active:1,retired:0,dead:0}]};
  return {rows:[{id:'fixture',club_situation:'Fixture'}]};
 }};
 return {db,calls};
}
for(const [situation,condition] of [['mercenary',"player_type='mercenary'"],['free','club_id IS NULL'],['club','club_id IS NOT NULL']]){
 test('sporting situation '+situation+' filters count and rows before pagination',async()=>{
  const {db,calls}=listFixture();
  const result=await listPlayers(db,new URLSearchParams({situation,status:'active',sort:'club_situation',dir:'desc',page:'2',limit:'25'}));
  const count=calls.find(x=>x.sql.includes('count(*)::int AS total FROM'));
  const rows=calls.at(-1);
  assert.ok(count.sql.includes(condition));assert.ok(rows.sql.includes(condition));
  assert.ok(rows.sql.includes('status=$1'));assert.deepEqual(count.args,['active']);
  assert.ok(rows.sql.includes('c.id=players.club_id'));assert.ok(rows.sql.includes('ORDER BY club_situation DESC'));
  assert.deepEqual(rows.args,['active',25,25]);assert.equal(result.total,1);
 });
}
test('legacy schema does not reference missing club table or column',async()=>{
 const {db,calls}=listFixture(false);
 await listPlayers(db,new URLSearchParams({situation:'free'}));
 assert.ok(calls.at(-1).sql.includes('NULL::uuid IS NULL'));
 assert.ok(!calls.at(-1).sql.includes('bb_game.clubs'));
});
test('unknown sporting situation is rejected',async()=>{
 const {db}=listFixture();
 await assert.rejects(listPlayers(db,new URLSearchParams({situation:'unknown'})),{status:400});
});
