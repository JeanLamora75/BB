import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function fixture(effect){const m=new MatchSession([TEAMS[0],TEAMS[0]],1,0);const a=m.prepare();const setup=a.map((ids,s)=>ids.slice(0,11).map((id,i)=>{const [x,y]=xy[i];return {id,cell:cell(s===0?x:25-x,y)};}));return {m,d:m.startNormalFixture(setup,cell(7,7),effect)};}
test('extra reroll changes dynamic resources',()=>{const {d}=fixture({kind:'extra-reroll',amount:[1,0],rolls:[3,1]});assert.deepEqual(d.rerolls,[4,3]);});
test('bribes survive half transition',()=>{const {m,d}=fixture({kind:'bribe',amount:[1,1]});for(let i=0;i<16;i++)d.endTurn();m.prepare();assert.deepEqual(m.bribes,[1,1]);assert.deepEqual(m.rerolls,[3,3]);});
test('invasion stuns and removes tackle zones',()=>{const {d}=fixture({kind:'invasion',targets:[0],rolls:[{id:0,roll:6}]});assert.equal(d.player(0).status,'stunned');assert.throws(()=>d.begin(0,'move'));d.assertConsistent();});
test('rock removes injured player',()=>{const {d}=fixture({kind:'rock',targets:[{id:0,injury:[6,6]}],rolls:[1,6]});assert.equal(d.player(0).status,'injured');assert.equal(d.occupant(cell(12,5)),-1);d.assertConsistent();});
test('weather updates and unresolved gust is rejected',()=>{const {d}=fixture({kind:'weather',weather:'rain',gust:false,rolls:[5,6]});assert.equal(d.weather,'rain');assert.throws(()=>fixture({kind:'weather',weather:'nice',gust:true,rolls:[3,3]}));});
test('unresolved spatial events cannot silently start a normal turn',()=>{for(const kind of ['perfect-defence','high-kick','quick-snap','blitz','riot'])assert.throws(()=>fixture({kind}));});
