import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {enumerateCombatPushes} from '../dist/ai/v2/combat-push.js';
const players=[{id:1,side:0,cell:cell(10,7),standing:true},{id:2,side:1,cell:cell(11,7),standing:true}];
test('three free directions each with and without pursuit',()=>{
 const r=enumerateCombatPushes(players,1,2,null,2);
 assert.equal(r.alternatives.length,6);
 assert.equal(r.alternatives.filter(a=>a.follow).length,3);
 assert.equal(r.truncated,false);
});
test('zero budget reports truncation',()=>{const r=enumerateCombatPushes(players,1,2,null,null,0);assert.equal(r.alternatives.length,0);assert.equal(r.truncated,true);});
test('enumeration does not mutate players',()=>{const before=JSON.stringify(players);enumerateCombatPushes(players,1,2,null,2);assert.equal(JSON.stringify(players),before);});
