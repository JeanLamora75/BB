import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {ballFlight} from '../dist/match/ball.js';
test('crowd carrier throw-in starts at last occupied square without scatter roll',()=>{const dice=[3,2,4];const f=ballFlight(cell(25,7),{die:()=>dice.shift(),uniform:()=>{throw Error('unexpected scatter');}},[1,0]);assert.equal(f.cell,cell(19,7));assert.equal(f.events[0].type,'crowd-ball');assert.equal(f.events[1].type,'throw-in');assert.equal(f.events[1].data.from,cell(25,7));});
test('illegal crowd exit rejected',()=>{assert.throws(()=>ballFlight(cell(10,7),{die:()=>1,uniform:()=>0},[1,0]));});
