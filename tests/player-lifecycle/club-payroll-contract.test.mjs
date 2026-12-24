import test from 'node:test';
import assert from 'node:assert/strict';
import {postgresClubRepository} from '../../server/club/repository.mjs';
import {commitPopulationBot} from '../../src/data-studio/services/world-population-bot-commit.mjs';
const loadConfig=async()=>({salaryRatePercent:3,maxReputationBonusPercent:40,periodHours:168});
test('human club completion forwards payroll configuration',async()=>{
 const calls=[];const db={query:async(sql,args)=>{calls.push({sql,args});return {rows:[]};}};
 await postgresClubRepository(db,db,{loadConfig}).complete('account');
 assert.equal(calls.length,1);
 assert.match(calls[0].sql,/complete_club_initialization/);
 assert.deepEqual(calls[0].args,['account',3,40]);
});
test('BOT commit forwards verified career history and payroll configuration',async()=>{
 const club={clubId:'bot',managerId:null,name:'Test Career Club',players:[{xp:6,progression:{applied:[{level:1,roll:[2,3],choice:{type:'skill',id:'Block'}}],pending:[]}}]};
 const calls=[];const db={query:async(sql,args)=>{calls.push({sql,args});return {rows:[]};},transaction:async fn=>fn(db)};
 const result=await commitPopulationBot(db,club,{finalize:async()=>club,loadConfig});
 assert.equal(result.replayed,false);
 const call=calls.find(c=>c.sql.includes('create_population_bot'));
 assert.deepEqual(JSON.parse(call.args[0]).players,club.players);
 assert.deepEqual(call.args.slice(2),[3,40]);
});
