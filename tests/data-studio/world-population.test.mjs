import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeLocality,worldPopulationCoverage,coverageSql} from '../../src/data-studio/services/world-population.mjs';
import {defaultClubConfig} from '../../server/club/config.mjs';
const config=defaultClubConfig();
const row={id:'a',stadiums:1,taverns:1,roster:[]};
const roster=[['lineman',10],['thrower',2],['catcher',2],['blitzer',2]].map(([position,quantity])=>({id:'bot',race:'human',initialized:true,playerRace:'human',position,quantity}));
test('complete monoracial BOT roster',()=>assert.equal(summarizeLocality({...row,roster},config).state,'complete'));
test('missing or mixed roster does not count',()=>{
 assert.equal(summarizeLocality(row,config).bots,0);
 assert.equal(summarizeLocality({...row,roster:roster.map((g,i)=>i===0?{...g,playerRace:'orc'}:g)},config).bots,0);
 assert.equal(summarizeLocality({...row,roster:roster.slice(1)},config).bots,0);
 assert.equal(summarizeLocality({...row,roster:roster.map(g=>({...g,initialized:false}))},config).bots,0);
});
test('coverage sums local deficits without compensation',async()=>{
 const db={query:async sql=>sql===coverageSql?{rows:[{...row,stadiums:3,roster},{...row,id:'b',stadiums:0,taverns:0}]}:{rows:[{parameters:config}]}};
 const result=await worldPopulationCoverage(db);
 assert.deepEqual(result.totals.missing,{stadiums:1,taverns:1,bots:1});
 assert.equal(result.totals.complete,1);
 assert.equal(result.totals.empty,1);
 assert.match(coverageSql,/manager_id IS NULL/);
});
