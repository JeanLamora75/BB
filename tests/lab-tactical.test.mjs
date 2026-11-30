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
 for(const p of r.players)for(let i=0;i<2;i++)assert.equal(p.inactiveHalves[i],p.fieldHalves[i]&&p.actions[i]===0);
 const ex=exportMatch(a);assert.deepEqual(JSON.parse(ex.tacticalJson),r);assert.deepEqual(ex.archive.tactical,r);
 console.log('BB-R4-SEED21 '+JSON.stringify({halves:r.halves,players:r.players,score:a.score}));
});
