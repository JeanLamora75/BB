import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,neighbors,CELLS} from '../dist/index.js';
import {buildTacticalMap,orientCell} from '../dist/ai/v2/tactical-map.js';

const players=[
 {id:0,side:0,cell:cell(0,0),status:'standing'},
 {id:1,side:1,cell:cell(1,1),status:'standing'},
 {id:2,side:0,cell:cell(2,2),status:'prone'},
 {id:3,side:1,cell:null,status:'standing'}
];
const input={players,side:0,attackX:25};

test('geometry: occupancy, zones, proximity and no input mutation',()=>{
 const before=JSON.stringify(input);
 const map=buildTacticalMap(input);
 assert.equal(map.cells.length,CELLS);
 assert.equal(map.cells[cell(0,0)].occupant,0);
 assert.equal(map.cells[cell(2,2)].occupant,2);
 assert.equal(map.cells[cell(25,14)].occupant,null);
 assert.equal(map.cells.filter(c=>c.zones[0].includes(0)).length,3);
 assert.equal(map.cells.filter(c=>c.zones[1].includes(1)).length,8);
 assert.ok(map.cells.every(c=>!c.zones[0].includes(2)&&!c.zones[1].includes(3)));
 assert.deepEqual(map.relations.find(r=>r.player===0).markedBy,[1]);
 assert.deepEqual(map.relations.find(r=>r.player===0).nearbyAllies,[2]);
 assert.deepEqual(map.relations.find(r=>r.player===0).adjacentAllies,[]);
 assert.equal(map.relations.length,3);
 assert.equal(JSON.stringify(input),before);
 assert.ok(Object.isFrozen(map.cells[0].zones[0]));
});

test('geometry: mirrored pitch preserves occupancy and influence',()=>{
 const original=buildTacticalMap(input);
 const mirror=buildTacticalMap({side:0,attackX:0,players:players.map(p=>({...p,cell:p.cell===null?null:orientCell(p.cell,0)}))});
 for(const c of original.cells){
  const at=orientCell(c.at,0);
  assert.equal(orientCell(at,0),c.at);
  assert.equal(orientCell(c.at,25),c.at);
  assert.equal(mirror.cells[at].occupant,c.occupant);
  assert.deepEqual(mirror.cells[at].zones,c.zones);
 }
 assert.deepEqual(mirror.relations,original.relations);
 assert.deepEqual(mirror.attackX,[0,25]);
 assert.deepEqual(buildTacticalMap({...input,side:1,attackX:0}).attackX,[25,0]);
});

test('geometry: order independence and invalid occupancy',()=>{
 assert.deepEqual(buildTacticalMap({...input,players:[...players].reverse()}),buildTacticalMap(input));
 assert.throws(()=>buildTacticalMap({...input,players:[...players,{id:4,side:1,cell:cell(0,0),status:'standing'}]}),/Duplicate/);
 assert.throws(()=>orientCell(0,12),/direction/);
 assert.equal(neighbors(cell(25,14)).length,3);
});
