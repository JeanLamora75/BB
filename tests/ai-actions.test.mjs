import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,Rng} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {candidates,playTurn} from '../dist/ai/policy-a.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function fixture(){let seed=0;while(Rng.fromSeed(seed,0).die(6)<3)seed++;return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:cell(7,7)});}
function held(){const d=fixture();d.begin(8,'move');d.step(cell(7,7));d.finishAction();const v=d.tacticalView();return {...v,players:v.players.map(p=>p.id===8?{...p,activated:false}:p)};}
test('common generator includes legal direct pass and handoff candidates',()=>{const v=held(),a=candidates(v,new SearchBudget(250));assert.ok(a.some(x=>x.kind==='pass'&&x.player===8));assert.ok(a.some(x=>x.kind==='handoff'&&x.player===8&&x.target===9));});
test('common generator excludes transfers already used',()=>{const v={...held(),used:['pass','handoff']};assert.ok(candidates(v,new SearchBudget(250)).every(x=>x.kind!=='pass'&&x.kind!=='handoff'));});
test('common generator includes a blitz after movement with budget',()=>{const v=fixture().tacticalView(),a=candidates(v,new SearchBudget(1000));assert.ok(a.some(x=>x.kind==='blitz'));});
test('common generator considers adjacent prone opponents for foul',()=>{const v=fixture().tacticalView();const modified={...v,players:v.players.map(p=>p.id===16?{...p,status:'prone'}:p)};assert.ok(candidates(modified,new SearchBudget(250)).some(x=>x.kind==='foul'&&x.target===16));});
test('zero budget remains legal fallback with expanded candidate types',()=>{const d=fixture();assert.equal(playTurn(d,new SearchBudget(0),250,()=>({kind:'end',value:0})).ended,true);});
