import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {ballFlight,catchThreshold,koReturns} from '../dist/match/ball.js';
function scripted(direction,rolls=[]){return {uniform:()=>direction,die:()=>{assert.ok(rolls.length);return rolls.shift();}};}
test('bounce on empty field is exactly one square',()=>{const a=ballFlight(cell(10,7),scripted(4));assert.equal(a.kind,'rest');assert.equal(a.cell,cell(11,7));});
test('sideline throw-in uses 2D6 and inward direction',()=>{const a=ballFlight(cell(10,0),scripted(1,[3,2,4]));assert.equal(a.cell,cell(10,6));assert.equal(a.events.find(e=>e.type==='throw-in').data.distance,6);});
test('end line throw-in travels inward',()=>{const a=ballFlight(cell(25,7),scripted(4,[3,2,3]));assert.equal(a.cell,cell(20,7));});
test('corner ambiguity explicitly stops',()=>{const a=ballFlight(cell(0,0),scripted(0));assert.equal(a.kind,'corner');assert.equal(a.cell,cell(0,0));});
test('catch modifiers and KO recovery table',()=>{assert.equal(catchThreshold(3,0,'nice'),4);assert.equal(catchThreshold(3,1,'rain'),6);assert.equal(catchThreshold(4,0,'nice'),3);assert.deepEqual([1,2,3,4,5,6].map(koReturns),[false,false,false,true,true,true]);});
