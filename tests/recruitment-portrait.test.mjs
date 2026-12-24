import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecruitmentRead} from '../server/recruitment/read.mjs';
for(const contracted of [false,true])test('recruitment portrait equipment context '+contracted,async()=>{
 const p={id:'p',gender:'male',position_id:'catcher',club_id:contracted?'c':null,portrait_config:{}};
 const master={},store={read:async()=>master};
 const service=createRecruitmentRead({pool:{query:async sql=>({rows:[sql.includes('bb_game.clubs')?{id:'c',race_id:'human',primary_color:'#112233',secondary_color:'#445566'}:p]})},storage:{readRace:async()=>({playerIds:['p']})},loadPortraitStore:async()=>store,renderMaster:async(s,m,player,profile,context)=>{
 assert.equal(s,store);assert.equal(m,master);assert.equal(player,p);assert.equal(profile.size,256);
 assert.deepEqual(context,{position:'catcher',helmet_visible:'0',...(contracted?{team_primary:'#112233',team_secondary:'#445566'}:{})});return Buffer.from('portrait');
 }});
 assert.equal((await service.portrait('a','p',256)).toString(),'portrait');
});
