import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {defensiveGain} from '../dist/ai/defense.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
const base=()=>new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,ballCell:cell(7,7)}).tacticalView();
function fixture(side=0,extra=false){
 const positions=[[0,8,7],[16,12,7],...(extra?[[1,11,6]]:[])];
 const swap=id=>side===0?id:id<16?id+16:id-16,flip=x=>side===0?x:25-x;
 const players=base().players.map(p=>{const e=positions.find(q=>swap(q[0])===p.id);return e?{...p,cell:cell(flip(e[1]),e[2]),status:'standing'}:{...p,cell:null,status:'reserve'};});
 return {...base(),side,attackX:side===0?25:0,players,ball:{kind:'held',player:swap(16)}};
}
const gain=(v,to)=>defensiveGain(v,v.players.find(p=>p.id===v.side*16),v.players.find(p=>p.id===v.ball.player),to);
test('R3-01: marginal pressure decreases when carrier is already marked',()=>{
 const a=gain(fixture(),cell(11,7)),b=gain(fixture(0,true),cell(11,7));assert.ok(a.pressure>b.pressure&&b.pressure>0);
});
test('R3-02: coverage rewards new forward lanes instead of duplicated coverage',()=>{
 const v=fixture(0,true);assert.ok(gain(v,cell(10,9)).coverage>gain(v,cell(10,5)).coverage);
});
test('R3-03: defensive gain mirrors and does not mutate state',()=>{
 const v=fixture(),before=structuredClone(v);assert.deepEqual(gain(v,cell(10,7)),gain(fixture(1),cell(15,7)));assert.deepEqual(v,before);
});
