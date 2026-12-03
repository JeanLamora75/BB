import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS} from '../dist/index.js';
import {validateSetup} from '../dist/match/rules.js';
import {autoSetup,simulateMatch} from '../dist/ai/match.js';
test('automatic formation is legal for every available roster size and orientation',()=>{for(let n=0;n<=16;n++)for(const side of [0,1]){const a=autoSetup(Array.from({length:n},(_,i)=>i),side);assert.equal(a.length,Math.min(n,11));validateSetup(side,n,a.map(p=>p.cell));}});
test('diagnostic A/A match reaches regulation finish',()=>{const m=simulateMatch([TEAMS[0],TEAMS[0]],['A','A'],42,0);assert.deepEqual(m.turns,[8,8]);assert.ok(m.events.some(e=>e.type==='half-start'));assert.ok(m.events.some(e=>e.type==='kickoff-draw'));assert.ok(m.events.every((e,i)=>e.seq===i));});
test('diagnostic match is deterministic',()=>{const a=simulateMatch([TEAMS[0],TEAMS[1]],['A','A'],17,1);assert.deepEqual(a,simulateMatch([TEAMS[0],TEAMS[1]],['A','A'],17,1));});
