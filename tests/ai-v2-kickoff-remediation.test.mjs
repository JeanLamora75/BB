import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {quickSnap} from '../dist/match/kickoff-spatial.js';
import {experimentalQuickSnap,experimentalPerfectDefence} from '../dist/ai/v2/experimental-kickoff.js';
test('quick snap moves toward landing without duplicate occupancy',()=>{
 const setup=[[{id:0,cell:cell(5,7)}],[{id:16,cell:cell(13,7)}]];
 const landing=cell(7,7),moves=experimentalQuickSnap(setup,0,landing);
 assert.equal(moves.length,1);
 assert.doesNotThrow(()=>quickSnap(setup,0,moves));
 assert.equal(setup[0][0].cell,cell(5,7));
});
test('unknown landing preserves original placement',()=>{
 const setup=[[{id:0,cell:cell(5,7)}],[{id:16,cell:cell(13,7)}]];
 assert.deepEqual(experimentalQuickSnap(setup,0,null),[]);
 assert.deepEqual(experimentalPerfectDefence(setup,1,1,null),setup[1]);
});
