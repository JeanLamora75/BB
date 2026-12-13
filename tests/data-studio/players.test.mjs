import test from 'node:test';import assert from 'node:assert/strict';import {playerCatalog,validatePlayer} from '../../src/data-studio/services/players.mjs';
const catalog=await playerCatalog();
const valid={first_name:'Éric',race_id:'human',position_id:'lineman',gender:'male',age:24,ma:6,st:3,ag:3,av:8,value:0};
test('minimal creation and nullable values',()=>{assert.deepEqual(validatePlayer(valid,catalog,{create:true}),valid);assert.deepEqual(validatePlayer({salary:null,morale:-1,skills:[]},catalog),{salary:null,morale:-1,skills:[]});});
test('reject invalid inputs and locked fields',()=>{for(const p of [{age:0},{value:-1},{ma:1.2},{race_id:'unknown'},{skills:['Block','Block']},{skills:['unknown']},{team_id:null},{id:'x'},{status:'deleted'},{portrait_config:[]}])assert.throws(()=>validatePlayer(p,catalog));assert.throws(()=>validatePlayer({},catalog,{create:true}));});
