import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS,Journal} from '../dist/index.js';
import {individualStats} from '../dist/stats/individual.js';
const teams=[TEAMS[0],TEAMS[1]];
test('L06-A attribue actions, TD et relances sans double comptage',()=>{
 const j=new Journal();
 j.append('action-start',{player:0,action:'move'});
 j.append('move',{player:0,from:12,to:13});
 j.append('pickup',{player:0,cell:13});
 j.append('dice-reroll',{player:0,check:'dodge',source:'team',roll:5,required:4});
 j.append('touchdown',{side:0,player:0});
 j.append('action-start',{player:16,action:'block'});
 j.append('block-roll',{attacker:16,defender:0,dice:'2',chooser:1});
 j.append('knockdown',{player:0,from:13,to:13,cause:'block'});
 const r=individualStats(j.snapshot(),teams);
 assert.equal(r.players[0].actions,1);
 assert.equal(r.players[0].pickups,1);
 assert.equal(r.players[0].touchdowns,1);
 assert.equal(r.players[0].knockdownsSuffered,1);
 assert.equal(r.players[0].teamRerolls,1);
 assert.equal(r.players[12].id,16);
 assert.equal(r.players[12].blocks,1);
 assert.equal(r.players[0].completedPasses,null);
 assert.equal(r.players[0].starPlayerPoints,null);
});
test('L06-A garde les identités miroir, sans contamination entre drives',()=>{
 const j=new Journal();
 for(let drive=0;drive<2;drive++){
  j.append('placement',{player:0,cell:150});
  j.append('placement',{player:16,cell:230});
  j.append('action-start',{player:16,action:'pass'});
  j.append('pass-roll',{player:16,roll:5,result:'accurate'});
  j.append('catch',{player:17,cell:231});
 }
 const r=individualStats(j.snapshot(),teams);
 assert.equal(r.players[0].passesAttempted,0);
 assert.equal(r.players[12].passesAttempted,2);
 assert.equal(r.players[12].accurateThrows,2);
 assert.equal(r.players[13].catches,2);
 assert.equal(r.players[12].completedPasses,null);
});
test('L06-A refuse le journal non contigu et signale les causes absentes',()=>{
 const j=new Journal();j.append('injury',{player:16,status:'injured'});
 j.append('block-reroll',{dice:'2,3'});
 const r=individualStats(j.snapshot(),teams);
 assert.equal(r.unassigned['injury-cause-unavailable'],1);
 assert.equal(r.unassigned['block-reroll'],1);
 assert.throws(()=>individualStats([{...j.snapshot()[0],seq:3}],teams),/non contigu/);
});
