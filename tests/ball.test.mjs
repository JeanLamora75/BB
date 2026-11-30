import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {ballFlight,catchThreshold,koReturns} from '../dist/match/ball.js';
function scripted(direction,rolls=[]){return {uniform:()=>direction,die:()=>{assert.ok(rolls.length);return rolls.shift();}};}
test('bounce on empty field is exactly one square',()=>{const a=ballFlight(cell(10,7),scripted(4));assert.equal(a.kind,'rest');assert.equal(a.cell,cell(11,7));});
test('sideline throw-in uses 2D6 and inward direction',()=>{const a=ballFlight(cell(10,0),scripted(1,[3,2,4]));assert.equal(a.cell,cell(10,6));assert.equal(a.events.find(e=>e.type==='throw-in').data.distance,6);});
test('end line throw-in travels inward',()=>{const a=ballFlight(cell(25,7),scripted(4,[3,2,3]));assert.equal(a.cell,cell(20,7));});
test('corner convention resolves three inward rays from top left',()=>{for(const [roll,x,y] of [[1,2,0],[3,2,2],[5,0,2]]){const a=ballFlight(cell(0,0),scripted(0,[roll,1,1]));assert.equal(a.kind,'rest');assert.equal(a.cell,cell(x,y));assert.ok(a.events.some(e=>e.type==='corner-convention'));}});
test('catch modifiers and KO recovery table',()=>{assert.equal(catchThreshold(3,0,'nice'),4);assert.equal(catchThreshold(3,1,'rain'),6);assert.equal(catchThreshold(4,0,'nice'),3);assert.deepEqual([1,2,3,4,5,6].map(koReturns),[false,false,false,true,true,true]);});

test('corner convention mirrors all four corners',()=>{for(const [x,y,dir,dx,dy] of [[0,0,0,1,1],[25,0,2,-1,1],[0,14,5,1,-1],[25,14,7,-1,-1]]){const f=ballFlight(cell(x,y),scripted(dir,[3,2,3]));assert.equal(f.cell,cell(x+5*dx,y+5*dy));}});

test('J2 V3 throw-in observation follows each actual square without extra RNG',()=>{
 const points=[];
 const plain=ballFlight(cell(10,0),scripted(1,[3,2,4]));
 const traced=ballFlight(cell(10,0),scripted(1,[3,2,4]),undefined,(x,y)=>points.push([x,y]));
 assert.deepEqual(traced,plain);
 assert.deepEqual(points,[[10,-1],[10,1],[10,2],[10,3],[10,4],[10,5],[10,6]]);
});
