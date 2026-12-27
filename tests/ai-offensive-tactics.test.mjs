import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {offensiveLaneGain,offensiveUrgency} from '../dist/ai/offense.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const tactic=id=>createTacticalContext(catalog.tactics.find(t=>t.id===id));
const view=(id,attackX=25)=>({attackX,side:0,bonus:false,match:{half:1,turns:[1,0],score:[0,0],tactic:tactic(id)}});
test('left and right preferences mirror across pitch and attacking direction',()=>{
 const from=cell(10,7),left=cell(10,3),right=cell(10,11);
 assert.ok(offensiveLaneGain(view('off_left'),from,left)>offensiveLaneGain(view('off_left'),from,right));
 assert.equal(offensiveLaneGain(view('off_left'),from,left),offensiveLaneGain(view('off_right'),from,right));
 assert.equal(offensiveLaneGain(view('off_left',0),from,right),offensiveLaneGain(view('off_left'),from,left));
});
test('axial and spread strategies prefer different lanes',()=>{
 const from=cell(10,7),to=cell(10,11);
 assert.ok(offensiveLaneGain(view('off_axial'),from,to)<0);
 assert.ok(offensiveLaneGain(view('off_spread'),from,to)>0);
 assert.equal(offensiveLaneGain({attackX:25},from,to),0);
});
test('tempo and risk modify urgency without changing neutral defaults',()=>{
 const axial=offensiveUrgency(view('off_axial')),spread=offensiveUrgency(view('off_spread'));
 assert.ok(axial.progress<spread.progress);
 assert.ok(axial.risk>spread.risk);
 assert.deepEqual(offensiveUrgency({side:0,bonus:false,match:{half:1,turns:[1,0],score:[0,0]}}),{remaining:8,progress:1,risk:1});
});
