import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,CELLS} from '../dist/index.js';
import {buildCorridorMap} from '../dist/ai/v2/corridor-map.js';
import {orientCell} from '../dist/ai/v2/tactical-map.js';
const unit=(id,side,x,y)=>({id,side,cell:cell(x,y),status:'standing'});
const anchor=cell(10,7);
const view={side:0,attackX:25,players:[unit(0,0,10,7),unit(1,1,12,6),unit(2,1,12,8)]};
test('corridor detects wings and allows lateral and backward connectivity',()=>{
 const before=JSON.stringify(view),m=buildCorridorMap(view,anchor);
 assert.equal(m.cells.length,CELLS);
 assert.equal(m.cells[cell(11,7)].open,false);
 assert.equal(m.cells[cell(9,7)].connected,true);
 assert.equal(m.cells[cell(9,7)].progress,-1);
 assert.equal(m.cells[cell(10,6)].connected,true);
 assert.equal(m.cells[cell(20,1)].connected,true);
 assert.equal(m.cells[cell(20,1)].lane,'upper-wing');
 assert.equal(m.cells[cell(20,13)].lane,'lower-wing');
 assert.equal(m.cells[cell(20,1)].depth,20);
 assert.equal(JSON.stringify(view),before);
});
test('geometric gap and mirror preserve depth and connectivity',()=>{
 const v={...view,players:[unit(0,0,10,7),unit(1,1,12,5),unit(2,1,12,9)]};
 const a=buildCorridorMap(v,anchor);
 assert.equal(a.cells[cell(12,7)].gap,true);
 const b=buildCorridorMap({...v,attackX:0,players:v.players.map(p=>({...p,cell:orientCell(p.cell,0)}))},orientCell(anchor,0));
 for(const c of a.cells)assert.deepEqual({...b.cells[orientCell(c.at,0)],at:c.at},c);
 assert.deepEqual(a.lanes,b.lanes);
});
test('no anchor and absent or incomplete reach are explicit',()=>{
 const a=buildCorridorMap(view,null);
 assert.equal(a.cells[0].progress,null);
 assert.equal(a.cells[0].connected,false);
 assert.equal(a.reachAvailable,false);
 const b=buildCorridorMap(view,anchor,{players:[],expanded:0,truncated:true});
 assert.equal(b.reachAvailable,true);
 assert.equal(b.reachTruncated,true);
});
