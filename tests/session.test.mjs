import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {MatchSession} from '../dist/match/session.js';
import {TurnClock} from '../dist/match/rules.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
function setup(available,half){return available.map((ids,s)=>ids.slice(0,11).map((id,i)=>{const [x,y]=xy[i];return {id,cell:cell((s===0)===(half===1)?x:25-x,y)};}));}
test('normal fixture closes after 16 turns, swaps sides, closes at 32',()=>{const m=new MatchSession([TEAMS[0],TEAMS[0]],1,0);for(let h=1;h<=2;h++){const a=m.prepare();assert.equal(m.half,h);assert.equal(m.receiver,h-1);assert.deepEqual(m.rerolls,[3,3]);const d=m.startNormalFixture(setup(a,h),cell(7,7));for(let i=0;i<16;i++)d.endTurn();assert.ok(d.closed);assert.throws(()=>d.endTurn());assert.equal(m.phase,h===1?'half-time':'finished');assert.deepEqual(m.turns,[8,8]);}m.finishFixture();assert.deepEqual(m.score,[0,0]);assert.equal(m.events().filter(e=>e.type==='turn-end').length,32);});
test('empty setup advances both counters and awards anonymous touchdown',()=>{const c=new TurnClock(0);c.emptySetup([0,4]);assert.deepEqual(c.turns,[2,2]);assert.deepEqual(c.score,[0,1]);assert.equal(c.receiver,0);for(let i=0;i<3;i++)c.emptySetup([0,0]);assert.equal(c.phase,'half-time');assert.deepEqual(c.score,[0,1]);});
test('invalid placement does not consume clock',()=>{const m=new MatchSession([TEAMS[0],TEAMS[0]],2,0);const a=m.prepare();assert.throws(()=>m.startNormalFixture([[],[]],cell(7,7)));assert.deepEqual(m.turns,[0,0]);m.startNormalFixture(setup(a,1),cell(7,7));assert.deepEqual(m.turns,[1,0]);});

test('injured player remains excluded after halftime and sides reverse',()=>{
 let verified=false;
 for(let seed=0;seed<1000;seed++){
  const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);
  if(m.weather==='heat')continue;
  const d=m.startNormalFixture(setup(m.prepare(),1),cell(7,7),{kind:'rock',targets:[{id:8,injury:[6,6]}],rolls:[1,6]});
  // A second casualty type is produced by an actual foul in a separate session below.
  assert.equal(d.player(8).status,'injured');
  for(let i=0;i<16;i++)d.endTurn();
  const a=m.prepare();assert.ok(!a[0].includes(8));assert.equal(m.receiver,1);assert.deepEqual(m.rerolls,[3,3]);
  const d2=m.startNormalFixture(setup(a,2),cell(7,7));
  assert.equal(d2.player(8).status,'injured');assert.equal(d2.player(8).cell,null);
  assert.equal(d2.player(0).cell,cell(13,5));assert.equal(d2.player(16).cell,cell(12,5));
  for(let i=0;i<16;i++)d2.endTurn();m.finishFixture();assert.equal(m.phase,'finished');assert.throws(()=>m.prepare());verified=true;break;
 }
 assert.ok(verified);
});
test('actual ejection persists into second half and cannot be placed again',()=>{
 let verified=false;
 for(let seed=0;seed<2000;seed++){
  const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);if(m.weather==='heat')continue;
  const d=m.startNormalFixture(setup(m.prepare(),1),cell(7,7),{kind:'invasion',targets:[16],rolls:[{id:16,roll:6}]});
  d.begin(0,'foul');d.foul(16);if(d.foulPending===null)continue;d.resolveEjection(false);
  for(let i=0;i<16;i++)d.endTurn();
  const a=m.prepare();assert.ok(!a[0].includes(0));
  const illegal=setup(a,2);illegal[0][0].id=0;assert.throws(()=>m.startNormalFixture(illegal,cell(7,7)));
  const d2=m.startNormalFixture(setup(a,2),cell(7,7));assert.equal(d2.player(0).status,'ejected');assert.equal(d2.player(0).cell,null);
  verified=true;break;
 }assert.ok(verified);
});
test('KO restart rolls are logged and determine availability',()=>{
 const observed=new Set();
 for(let seed=0;seed<1000&&observed.size<2;seed++){
  const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);if(m.weather==='heat')continue;
  const d=m.startNormalFixture(setup(m.prepare(),1),cell(7,7),{kind:'rock',targets:[{id:8,injury:[4,4]}],rolls:[1,6]});
  assert.equal(d.player(8).status,'ko');for(let i=0;i<16;i++)d.endTurn();
  const a=m.prepare(),e=m.events().filter(e=>e.type==='ko-roll'&&e.data.player===8);
  assert.equal(e.length,1);const returns=e[0].data.roll>=4;assert.equal(a[0].includes(8),returns);observed.add(returns);
  const d2=m.startNormalFixture(setup(a,2),cell(7,7));assert.equal(d2.player(8).status,returns?'standing':'ko');
 }assert.equal(observed.size,2);
});
test('extra rerolls expire at halftime',()=>{
 const m=new MatchSession([TEAMS[0],TEAMS[0]],1,0);
 const d=m.startNormalFixture(setup(m.prepare(),1),cell(7,7),{kind:'extra-reroll',amount:[1,1],rolls:[3,3]});
 assert.deepEqual(m.rerolls,[4,4]);for(let i=0;i<16;i++)d.endTurn();m.prepare();assert.deepEqual(m.rerolls,[3,3]);
});

test('heat excludes exactly players rolling one at the next setup',()=>{
 let verified=false;
 for(let seed=0;seed<1000;seed++){
  const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);
  if(m.weather!=='heat')continue;
  const a=m.prepare(),d=m.startNormalFixture(setup(a,1),cell(7,7));
  for(let i=0;i<16;i++)d.endTurn();
  const next=m.prepare(),rolls=m.events().filter(e=>e.type==='heat-roll');
  assert.equal(rolls.length,22);
  if(!rolls.some(e=>e.data.roll===1))continue;
  for(const e of rolls)assert.equal(next[Math.floor(e.data.player/16)].includes(e.data.player),e.data.roll!==1);
  assert.ok(next[0].includes(11));assert.ok(next[1].includes(27));
  if(next.some(ids=>ids.length<3))continue;
  const d2=m.startNormalFixture(setup(next,2),cell(7,7));
  for(const e of rolls.filter(e=>e.data.roll===1))assert.equal(d2.player(e.data.player).cell,null);
  verified=true;break;
 }assert.ok(verified);
});
test('touchdown closes current drive and keeps score and counters for restart',()=>{
 const c=new TurnClock(0);c.beginDrive(0);c.finish(0);
 assert.equal(c.phase,'setup');assert.deepEqual(c.score,[1,0]);assert.deepEqual(c.turns,[1,0]);assert.equal(c.receiver,1);
 c.beginDrive(1);assert.deepEqual(c.turns,[1,1]);assert.equal(c.active,1);
});
test('riot at seventh receiving turn restores one turn to each side',()=>{
 const c=new TurnClock(0);c.beginDrive(0);
 for(let i=0;i<12;i++)c.finish();
 c.finish(0);assert.deepEqual(c.turns,[7,6]);assert.equal(c.receiver,1);
 c.beginDrive(1);c.finish(1);assert.deepEqual(c.turns,[7,7]);assert.equal(c.receiver,0);
 c.riot();assert.deepEqual(c.turns,[6,6]);c.beginDrive(0);assert.deepEqual(c.turns,[7,6]);
});
test('riot with intermediate counter clamps at zero without negative turns',()=>{
 const c=new TurnClock(0);c.beginDrive(0);c.finish(0);assert.deepEqual(c.turns,[1,0]);
 c.riot();assert.deepEqual(c.turns,[2,1]);c.riot(6);assert.deepEqual(c.turns,[1,0]);
});
test('last turn touchdown closes half without creating a ninth turn',()=>{
 const c=new TurnClock(0);c.beginDrive(0);for(let i=0;i<15;i++)c.finish();
 assert.deepEqual(c.turns,[8,8]);assert.equal(c.active,1);c.finish(1);
 assert.equal(c.phase,'half-time');assert.deepEqual(c.score,[0,1]);assert.deepEqual(c.turns,[8,8]);
 assert.throws(()=>c.beginDrive(0));c.secondHalf();assert.deepEqual(c.turns,[0,0]);assert.deepEqual(c.score,[0,1]);assert.equal(c.receiver,1);
});

test('actual touchdown triggers new engagement and keeps a single ordered journal',()=>{
 let verified=false;
 for(let seed=0;seed<2000&&!verified;seed++){
  const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);if(m.weather!=='nice')continue;
  const d=m.startNormalFixture(setup(m.prepare(),1),cell(7,7));
  // Run around the formation on the bottom flank, with ordinary turn limits.
  const route=[[7,7],[7,8],[7,9],[7,10],[8,11],[9,12],[10,13],[11,13],[12,13],[13,13],[14,13],[15,13],[16,13],[17,13],[18,13],[19,13],[20,13],[21,13],[22,13],[23,13],[24,13],[25,13]];
  let i=0,failed=false;
  while(i<route.length&&!failed){
   d.begin(8,'move');
   for(let n=0;n<8&&i<route.length;n++,i++){d.step(cell(...route[i]));if(d.pending){failed=true;break;}}
   if(failed)break;
   d.finishAction();if(i<route.length){d.endTurn();d.endTurn();}
  }
  if(failed)continue;
  assert.equal(d.closed,true);assert.deepEqual(m.score,[1,0]);assert.equal(m.receiver,1);assert.equal(m.phase,'setup');
  const before=m.events();assert.equal(before.filter(e=>e.type==='touchdown').length,1);
  const a=m.prepare();assert.deepEqual(m.events().slice(0,before.length),before);
  const next=m.startNormalFixture(setup(a,1),cell(18,7));assert.equal(next.side,1);assert.deepEqual(m.score,[1,0]);assert.deepEqual(m.turns,[3,3]);assert.equal(m.events().filter(e=>e.type==='touchdown').length,1);
  assert.ok(m.events().every((e,i)=>e.seq===i));verified=true;
 }assert.ok(verified);
});
test('initial crowd and weather dice individually recorded',()=>{const m=new MatchSession([TEAMS[0],TEAMS[0]],42,0),e=m.events();assert.equal(e.filter(x=>x.type==='crowd-roll').length,2);assert.equal(e.filter(x=>x.type==='weather-roll').length,1);for(const x of e.filter(x=>['crowd-roll','weather-roll'].includes(x.type)))for(const k of ['die1','die2'])assert.ok(x.data[k]>=1&&x.data[k]<=6);});
test('kickoff draw records individual event dice and all extra random draws',()=>{for(let seed=0;seed<100;seed++){const m=new MatchSession([TEAMS[0],TEAMS[0]],seed,0);m.drawKickoff(setup(m.prepare(),1),cell(7,7));const e=m.events(),k=e.find(x=>x.type==='kickoff-draw');assert.equal(k.data.die1+k.data.die2,k.data.sum);for(const x of e.filter(x=>x.type==='kickoff-random'))assert.ok(x.data.kind==='die'?x.data.value>=1&&x.data.value<=x.data.bound:x.data.value>=0&&x.data.value<x.data.bound);}});
