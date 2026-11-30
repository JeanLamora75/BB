import test from 'node:test';
import assert from 'node:assert/strict';
import {TEAMS,cell,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {simulateMatch} from '../dist/ai/match.js';
import {replayAt,narrateEvent,reconstructReplay} from '../dist/replay/replay.js';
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
 for(const f of r.j2.frames)assert.deepEqual(replayAt(r,f.index),f.state);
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
