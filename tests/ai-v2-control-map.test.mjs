import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,CELLS} from '../dist/index.js';
import {buildControlMap} from '../dist/ai/v2/control-map.js';
import {orientCell} from '../dist/ai/v2/tactical-map.js';
const view={side:0,attackX:25,players:[
 {id:0,side:0,cell:cell(5,5),status:'standing'},
 {id:1,side:0,cell:cell(5,6),status:'standing'},
 {id:2,side:1,cell:cell(7,5),status:'standing'},
 {id:3,side:1,cell:cell(7,6),status:'prone'},
 {id:4,side:1,cell:cell(20,12),status:'standing'}
]};
test('control separates presence, standing numbers and tackle zones',()=>{
 const before=JSON.stringify(view),m=buildControlMap(view);
 assert.equal(m.cells.length,CELLS);
 const c=m.cells[cell(6,5)];
 assert.equal(c.control,'contested');
 assert.deepEqual(c.presence,[[0,1],[2,3]]);
 assert.deepEqual(c.standing,[[0,1],[2]]);
 assert.equal(c.balance,1);
 assert.equal(m.cells[cell(4,5)].control,'side0');
 assert.equal(m.cells[cell(0,0)].control,'free');
 assert.equal(m.players.find(p=>p.player===4).isolated,true);
 assert.deepEqual(m.reachAvailable,[false,false]);
 assert.equal(JSON.stringify(view),before);
});
test('control is mirrored and deterministic',()=>{
 const a=buildControlMap(view),b=buildControlMap({...view,attackX:0,players:[...view.players].reverse().map(p=>({...p,cell:orientCell(p.cell,0)}))});
 for(const c of a.cells){const d=b.cells[orientCell(c.at,0)];assert.deepEqual({...d,at:c.at},c);}
 assert.deepEqual(a.players,b.players);
});
test('arrival alternatives are deduplicated by player and unknown remains explicit',()=>{
 const at=cell(6,5);
 const make=(player,status,paths)=>({player,exhausted:status==='unknown',cells:Array.from({length:CELLS},(_,i)=>({at:i,status:i===at?status:'not-found',paths:i===at?paths:[]}))});
 const reach={players:[make(0,'reachable',[{success:.5},{success:.8}]),make(1,'unknown',[])],expanded:2,truncated:true};
 const m=buildControlMap(view,[reach,null]);
 assert.deepEqual(m.cells[at].arrivals,[[{player:0,success:.8}],[]]);
 assert.deepEqual(m.cells[at].unknown,[[1],[]]);
 assert.deepEqual(m.reachAvailable,[true,false]);
 assert.deepEqual(m.reachTruncated,[true,false]);
});
