import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
function fixture(seed,landing,effect){return new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed,weather:'nice',setup,ballCell:landing??cell(7,7),kickoffLanding:{receiver:0,cell:landing},onBonusEnd:()=>0,...(effect?{kickoff:effect}:{})});}
test('direct kickoff reception has no accurate-pass bonus',()=>{let found=false;for(let seed=0;seed<100;seed++){const d=fixture(seed,cell(8,7));if(d.pending?.check!=='catch')continue;assert.equal(d.pending.required,4);found=true;break;}assert.ok(found);});
test('all stunned receivers remain selectable for touchback',()=>{const targets=setup[0].map(p=>p.id);const d=fixture(1,null,{kind:'invasion',targets,rolls:targets.map(id=>({id,roll:6}))});assert.equal(d.ball.kind,'touchback');assert.deepEqual(d.touchbackOptions(),targets);d.awardTouchback(8);assert.ok(d.events().some(e=>e.type==='touchback-prone-convention'));assert.ok(d.events().some(e=>e.type==='kickoff-bounce'));d.assertConsistent();});

test('touchback without any on-pitch receiver resumes with loose ball',()=>{const unavailable=TEAMS[0].players.map((_,id)=>({id,status:'injured'}));const d=new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup:[[],setup[1]],unavailable,ballCell:cell(7,7),kickoffLanding:{receiver:0,cell:null},onBonusEnd:()=>0});assert.equal(d.landingActive,false);assert.deepEqual(d.ball,{kind:'loose',cell:cell(6,7)});assert.ok(d.events().some(e=>e.type==='touchback-empty-convention'));d.assertConsistent();});
