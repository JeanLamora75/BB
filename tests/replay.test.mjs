import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS,cell,Rng} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
import {Drive} from '../dist/match/drive.js';
import {simulateMatch} from '../dist/ai/match.js';
import {replayAt,narrateEvent,reconstructReplay,ReplayRecorder,validateReplay,replayDeltas} from '../dist/replay/replay.js';
const match=()=>simulateMatch([TEAMS[0],TEAMS[1]],['A','A'],17,1);
test('L06-D envelope contains four levels and independently restores observed command boundaries',()=>{
 const m=match(),r=m.replay;
 assert.equal(r.schema,'bb-replay-v1');assert.equal(r.metadata.seed,17);
 assert.deepEqual(r.j0.score,m.score);assert.deepEqual(r.j0.statistics,m.statistics);
 assert.deepEqual(r.j2.events,m.events);assert.deepEqual(r.j3,m.aiDiagnostics);
 assert.ok(r.j2.frames.some(f=>f.operation==='step'));
 assert.ok(r.j2.frames.some(f=>f.operation==='kickoff-resolved'));
 assert.equal(replayAt(r,0).phase,'setup');
 const end=replayAt(r,r.j2.frames.length-1);
 assert.equal(end.phase,'finished');assert.deepEqual(end.score,m.score);assert.deepEqual(end.turns,m.turns);
 // Validate the entire archive once, then independently reconstruct every frame.
 // replayAt validates the entire archive on each call; exhaustive calls are quadratic.
 validateReplay(r);
 assert.deepEqual(reconstructReplay(r.j2.deltas),r.j2.frames);
 const samples=new Set([0,Math.floor(r.j2.frames.length/2),r.j2.frames.length-1]);
 for(const op of new Set(r.j2.frames.map(f=>f.operation)))samples.add(r.j2.frames.find(f=>f.operation===op).index);
 for(const i of samples)assert.deepEqual(replayAt(r,i),r.j2.frames[i].state);
});
test('L06-D serialized replay is deterministic and playback cannot mutate stored observations',()=>{
 const a=match().replay,b=match().replay;
 assert.deepEqual(a,b);
 const copy=JSON.parse(JSON.stringify(a));
 const state=replayAt(copy,0);state.score[0]=99;
 assert.equal(replayAt(copy,0).score[0],0);
 assert.deepEqual(copy,a);
});
test('L06-D rejects incomplete and out-of-order archives rather than guessing',()=>{
 const r=match().replay;
 const copy=()=>JSON.parse(JSON.stringify(r));
 let bad=copy();bad.j2.frames.pop();assert.throws(()=>replayAt(bad,0),/incomplet|Transitions incohérentes/);
 bad=copy();bad.j2.events[1].seq=99;assert.throws(()=>replayAt(bad,0),/contigu/);
 bad=copy();bad.j2.frames[1].eventCount=-1;assert.throws(()=>replayAt(bad,0),/Instantané|Transitions incohérentes/);
 bad=copy();bad.j0.score[0]++;assert.throws(()=>replayAt(bad,0),/incohérente/);
 assert.throws(()=>replayAt(r,-1),/Index/);
});
test('L06-D French narration is a separate presentation of recorded facts',()=>{
 const e={version:1,seq:0,type:'touchdown',data:{side:1,player:18}};
 assert.match(narrateEvent(e),/équipe 2.*18/);
 assert.equal(narrateEvent({...e,type:'unknown'}),null);
});

test('J2 internal observations and deltas reconstruct every recorded frame',()=>{
 const r=match().replay;
 assert.equal(r.coverage,'observed-transitions');
 assert.ok(r.j2.frames.some(f=>f.operation==='move-committed'));
 assert.ok(r.j2.frames.some(f=>f.operation==='drive-ready'));
 assert.deepEqual(reconstructReplay(r.j2.deltas),r.j2.frames);
 const copy=JSON.parse(JSON.stringify(r));
 copy.j2.deltas[0].changes.score=[99,99];
 assert.throws(()=>replayAt(copy,0),/Transitions incohérentes/);
});

test('J2 V3 recorded injuries and rerolls agree with their journal events',()=>{
 const r=match().replay;
 const frames=r.j2.frames,events=r.j2.events;
 for(const e of events.filter(e=>['injury','foul-injury','crowd-injury','kickoff-injury'].includes(e.type))){
  const f=frames.find(f=>f.eventCount===e.seq+1&&f.operation==='injury-resolved');
  assert.ok(f,'missing injury observation');
  const p=f.state.drive.view.players.find(p=>p.id===e.data.player);
  assert.equal(p.status,e.data.status);
  if(['ko','injured','reserve'].includes(p.status))assert.equal(p.cell,null);
 }
 for(const e of events.filter(e=>e.type==='dice-reroll')){
  const f=frames.find(f=>f.eventCount===e.seq+1&&f.operation==='dice-rerolled');
  assert.ok(f,'missing reroll observation');assert.equal(f.state.drive.pending,null);
 }
 // The full match may legitimately contain no reroll; a forced fixture below covers it.
});
test('J2 V3 clock observations and trajectory coordinates remain consistent',()=>{
 const r=match().replay,frames=r.j2.frames;
 let score=[0,0],half=1;
 for(const f of frames){
  assert.ok(f.state.half>=half);half=f.state.half;
  assert.ok(f.state.score.every((n,i)=>n>=score[i]));score=f.state.score;
  assert.ok(f.state.turns.every(n=>Number.isInteger(n)&&n>=0&&n<=8));
  if(f.operation==='turn-clock-committed')assert.equal(f.state.phase,'turn');
  if(f.operation==='ball-flight-step'||f.operation==='pass-scatter-step'){
   const t=f.state.drive.trajectory;assert.ok(t);assert.ok(Number.isInteger(t.x)&&Number.isInteger(t.y));
  }
 }
 assert.deepEqual(score,r.j0.score);
 assert.deepEqual(reconstructReplay(r.j2.deltas),frames);
});

const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
test('J2 V4 forced pickup reroll is observed with the actual counter and unchanged RNG',()=>{
 let seed=0;while(Rng.fromSeed(seed,0).die(6)<3)seed++;
 const observed=[];
 const options={teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:cell(7,7),reviewSuccessfulRolls:true};
 const d=new Drive({...options,observe:(op,state,count)=>observed.push({op,state:JSON.parse(JSON.stringify(state)),count})});
 const plain=new Drive(options);
 for(const x of [d,plain]){x.begin(8,'move');x.step(cell(7,7));x.resolveFailure('team');}
 const f=observed.find(f=>f.op==='dice-rerolled');assert.ok(f);assert.deepEqual(f.state.rerolls,[2,3]);assert.equal(f.state.pending,null);
 assert.equal(d.events()[f.count-1].type,'dice-reroll');
 assert.deepEqual(d.events(),plain.events());assert.deepEqual(d.tacticalView(),plain.tacticalView());
});
test('J2 V4 block reroll records actual replacement faces and team resource',()=>{
 const frames=[];const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,ballCell:cell(7,7),observe:(op,state,count)=>frames.push({op,state:JSON.parse(JSON.stringify(state)),count})});
 d.begin(0,'block');d.startBlock(16,[],[]);d.rerollBlock();
 const f=frames.find(f=>f.op==='block-rerolled');assert.ok(f);assert.deepEqual(f.state.rerolls,[2,3]);assert.deepEqual(f.state.blockPending.faces,d.blockPending.faces);assert.equal(f.state.blockPending.retried,true);
 assert.equal(d.events()[f.count-1].type,'block-reroll');
});

test('J2 V4 actual interception with Catch reroll records new holder without pass roll',()=>{
 let seed=0;for(;seed<10000;seed++){const r=Rng.fromSeed(seed,0);if(r.die(6)>=3&&r.die(6)===1&&r.die(6)===6)break;}assert.ok(seed<10000);
 const moved=setup.map(s=>s.map(p=>({...p})));moved[1][8].cell=cell(10,7);
 const frames=[];const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,kickoffPlacement:moved,ballCell:cell(7,7),observe:(op,state,count)=>frames.push({op,state:JSON.parse(JSON.stringify(state)),count})});
 d.begin(8,'pass');d.step(cell(7,7));d.declarePass(cell(15,7),[4,7,10,13],1);d.chooseInterception(1,24);d.resolveFailure('skill');
 assert.ok(frames.some(f=>f.op==='dice-rerolled'&&f.state.rerolls[0]===3));
 assert.ok(frames.some(f=>f.op==='ball-caught'&&f.state.view.ball.player===24));
 assert.ok(!d.events().some(e=>e.type==='pass-roll'));d.assertConsistent();
});
test('J2 V4 KO recovery and halftime are recorded with actual availability',()=>{
 const seen=new Set();
 for(let seed=0;seed<1000&&seen.size<2;seed++){
  const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);if(m.weather==='heat')continue;
  const recorder=new ReplayRecorder(m);m.prepare();
  const d=m.startNormalFixture(setup,cell(7,7),{kind:'rock',targets:[{id:8,injury:[4,4]}],rolls:[1,6]});
  for(let i=0;i<16;i++)d.endTurn();
  const available=m.prepare(),f=recorder.frames().find(f=>f.operation==='ko-resolved');
  assert.ok(f);const e=m.events()[f.eventCount-1];assert.equal(e.type,'ko-roll');
  const returned=e.data.roll>=4;seen.add(returned);
  assert.equal(f.state.unavailable.some(p=>p.id===8),!returned);
  assert.equal(available[0].includes(8),returned);
  const h=recorder.frames().find(f=>f.operation==='half-clock-committed');assert.equal(h.state.half,2);assert.deepEqual(h.state.turns,[0,0]);
 }
 assert.equal(seen.size,2);
});
test('J2 V4 all eleven kickoff events preserve actual observed clock after landing',()=>{
 const seen=new Set();
 for(let seed=0;seed<1000&&seen.size<11;seed++){
  const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);m.prepare();m.drawKickoff(setup,cell(7,7));const k=m.kickoffPending;if(seen.has(k.sum))continue;
  const recorder=new ReplayRecorder(m);const d=m.resolveKickoff();if(d.bonusActive)d.endTurn();
  for(let i=0;i<100&&d.landingActive;i++){if(d.pending)d.resolveFailure('decline');else d.awardTouchback(d.touchbackOptions()[0]);}
  const f=recorder.frames().find(f=>f.operation==='turn-clock-committed');assert.ok(f);assert.equal(f.state.phase,'turn');assert.deepEqual(f.state.turns,m.turns);seen.add(k.sum);
 }
 assert.equal(seen.size,11);
});

test('J2 V4 actual inaccurate pass records every scatter coordinate without changing the outcome',()=>{
 const observed=[];
 let seed=0;for(;seed<10000;seed++){const rng=Rng.fromSeed(seed,0);if(rng.die(6)>=3&&rng.die(6)===2)break;}assert.ok(seed<10000);
 const options={teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:cell(7,7)};
 const traced=new Drive({...options,observe:(op,state,count)=>observed.push({op,state:JSON.parse(JSON.stringify(state)),count})}),plain=new Drive(options);
 for(const d of [traced,plain]){
  d.begin(8,'pass');d.step(cell(7,7));d.pass(cell(8,8),[4,7,10,13],1);
  for(let i=0;i<100&&d.pending;i++)d.resolveFailure('decline');
  assert.equal(d.pending,null);d.assertConsistent();
 }
 const events=traced.events();
 assert.equal(events.find(e=>e.type==='pass-roll').data.result,'inaccurate');
 const scatter=events.filter(e=>e.type==='pass-scatter');
 assert.equal(scatter.length,3);
 const frames=observed.filter(f=>f.op==='pass-scatter-step');
 assert.equal(frames.length,scatter.length);
 for(let i=0;i<scatter.length;i++){
  assert.equal(frames[i].count,scatter[i].seq+1);
  assert.deepEqual(frames[i].state.trajectory,{x:scatter[i].data.x,y:scatter[i].data.y,kind:'scatter'});
 }
 assert.equal(traced.replayView().trajectory,null);
 assert.deepEqual(traced.events(),plain.events());assert.deepEqual(traced.tacticalView(),plain.tacticalView());
});

test('J2 audit rejects altered statistics, summary and coherent-but-invalid board observations',()=>{
 const r=match().replay,copy=()=>JSON.parse(JSON.stringify(r));
 validateReplay(r);
 let bad=copy();bad.j0.statistics.teams[0].actions++;assert.throws(()=>validateReplay(bad),/Statistiques/);
 bad=copy();bad.j1.pop();assert.throws(()=>validateReplay(bad),/Résumé/);
 bad=copy();const f=bad.j2.frames.find(f=>f.state.drive?.view.players.filter(p=>p.cell!==null).length>1);
 const players=f.state.drive.view.players.filter(p=>p.cell!==null);players[1].cell=players[0].cell;
 bad.j2.deltas=replayDeltas(bad.j2.frames);assert.throws(()=>validateReplay(bad),/Position/);
});

import {exportMatch} from '../dist/export/match.js';
import {matchFingerprints} from '../dist/export/hash.js';
import {EXPERIMENTAL_PRESET} from '../dist/ai/v2/experimental-config.js';
test('V2X replay export preserves configuration and diagnostics through JSON',async()=>{
 const m=(()=>{try{return simulateMatch([TEAMS[0],TEAMS[1]],['A','A'],17,1,undefined,1,undefined,{versions:['V2X','V1'],v2Budgets:[4096,2048]});}catch(error){console.error('V2X replay failure',JSON.stringify({phase:error.phase,step:error.step,turn:error.v2xDiagnostics?.at(-1),score:error.partial?.score,turns:error.partial?.turns}));throw error;}})();
 const r=m.replay;
 assert.deepEqual(r.metadata.aiVersions,['V2X','V1']);
 assert.deepEqual(r.metadata.v2EffectiveBudgets,[4096,2048]);
 assert.deepEqual(r.metadata.experimentalPreset,EXPERIMENTAL_PRESET);
 assert.ok(r.metadata.experimentalLimits[0]);assert.equal(r.metadata.experimentalLimits[1],null);
 assert.deepEqual(r.v2xDiagnostics,m.v2xDiagnostics);
 assert.deepEqual(r.v2xBonusDiagnostics,m.v2xBonusDiagnostics);
 const ex=exportMatch(m),copy=JSON.parse(ex.json).replay;
 validateReplay(copy);
 const bad=structuredClone(copy);bad.metadata.v2EffectiveBudgets[0]++;
 assert.throws(()=>validateReplay(bad),/Limites replay V2X/);
 const missing=structuredClone(copy);delete missing.v2xDiagnostics;
 assert.throws(()=>validateReplay(missing),/Diagnostics replay V2X/);
 assert.deepEqual(copy.v2xDiagnostics,JSON.parse(JSON.stringify(m.v2xDiagnostics)));
 assert.match(ex.v2xCsv,/combatBudgetRefusals/);
 const fp=await matchFingerprints(m);
 assert.ok(fp.sections.v2xDiagnostics);assert.ok(fp.sections.v2xBonusDiagnostics);
 assert.deepEqual(await matchFingerprints({...m,replay:copy}),fp);
});
test('historical replay does not acquire experimental sections',()=>{
 const m=match();
 assert.equal(m.replay.metadata.experimentalPreset,undefined);
 assert.equal(m.replay.v2xDiagnostics,undefined);
 assert.equal(exportMatch(m).v2xCsv,undefined);
});
