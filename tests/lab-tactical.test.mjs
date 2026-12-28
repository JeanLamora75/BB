import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS} from '../dist/index.js';
import {simulateMatch} from '../dist/ai/match.js';
import {exportMatch} from '../dist/export/match.js';
import {tacticalReport} from '../dist/lab/tactical-report.js';
test('R4: observed participation, pickup counts, turn reasons and deterministic export',()=>{
 const a=simulateMatch([TEAMS[0],TEAMS[1]],['A','B'],21,0),r=tacticalReport(a);
 assert.deepEqual(r,tacticalReport(a));
 assert.equal(r.players.reduce((n,p)=>n+p.actions.reduce((x,y)=>x+y,0),0),a.events.filter(e=>e.type==='action-start').length);
 assert.equal(r.halves.reduce((n,h)=>n+h.pickupAttempts,0),a.events.filter(e=>e.type==='dice-roll'&&e.data.check==='pickup').length);
 assert.equal(r.halves.reduce((n,h)=>n+h.pickups,0),a.events.filter(e=>e.type==='pickup').length);
 assert.equal(r.turnEnds.length,a.aiDiagnostics.length);
 for(const p of r.players)for(let i=0;i<2;i++){
  assert.equal(p.inactiveHalves[i],p.fieldHalves[i]&&p.actions[i]===0);
  assert.ok(p.carrierMoves[i]<=p.moves[i],`carrier move count exceeds regulatory moves: ${p.id}/${i+1}`);
 }
 const frames=a.replay.j2.frames;
 const duplicateFrames=frames.flatMap(f=>f.operation==='move-committed'?[f,f,f]:[f]);
 const duplicated={...a,replay:{...a.replay,j2:{...a.replay.j2,frames:duplicateFrames}}};
 assert.deepEqual(tacticalReport(duplicated),r);
 const touchdowns=a.events.filter(e=>e.type==='touchdown');
 assert.equal(touchdowns.length,a.score.reduce((sum,n)=>sum+n,0));
 for(const e of touchdowns){
  const scorer=r.players.find(p=>p.id===e.data.player);
  assert.ok(scorer);
  assert.equal(scorer.closestToGoal,0);
 }
 // A touchdown by reception need not involve any carrier movement.
 assert.ok(r.players.some(p=>p.carrierMoves.some(n=>n>0)));
 const ex=exportMatch(a);assert.deepEqual(JSON.parse(ex.tacticalJson),r);assert.deepEqual(ex.archive.tactical,r);
 console.log('BB-R4-SEED21 '+JSON.stringify({halves:r.halves,players:r.players,score:a.score}));
});

test('R4-QA: carrier progress counts only unique move actor events, including lateral moves',()=>{
 const a=simulateMatch([TEAMS[0],TEAMS[1]],['A','B'],21,0),r=tacticalReport(a);
 const expected=new Map();
 for(const e of a.events.filter(e=>e.type==='move')){
  const f=a.replay.j2.frames.find(f=>f.eventCount===e.seq+1&&f.operation==='move-committed');
  const v=f?.state.drive?.view;if(!v||v.closed||v.ball.kind!=='held'||v.ball.player!==e.data.player)continue;
  const q=v.players.find(p=>p.id===e.data.player);if(q?.cell!==e.data.to)continue;
  const k=q.id+':'+f.state.half;
  const attack=q.side===v.side?v.attackX:25-v.attackX;
  const x=expected.get(k)??{moves:0,progress:0};
  x.moves++;x.progress+=Math.abs(e.data.from%26-attack)-Math.abs(e.data.to%26-attack);expected.set(k,x);
 }
 for(const p of r.players)for(let i=0;i<2;i++){
  const e=expected.get(p.id+':'+(i+1))??{moves:0,progress:0};
  assert.equal(p.carrierMoves[i],e.moves);assert.equal(p.carrierProgress[i],e.progress);
 }
});
