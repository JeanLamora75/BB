import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {passRange,passModifier,passThreshold,scatterPass} from '../dist/match/pass.js';
const limits=[4,7,10,13]; // synthetic ruler, NOT LRB6 calibration
test('range uses target square extent and higher band on boundary',()=>{assert.equal(passRange(cell(0,0),cell(3,0),limits),'quick');assert.equal(passRange(cell(0,0),cell(4,0),limits),'short');assert.equal(passRange(cell(0,0),cell(3,0),[3.5,7,10,13]),'short');assert.equal(passRange(cell(0,0),cell(13,0),limits),null);});
test('range classification is symmetric under reflection and axis exchange',()=>{for(let x=0;x<13;x++)for(let y=0;y<13;y++){if(!x&&!y)continue;const a=passRange(cell(0,0),cell(x,y),limits);assert.equal(a,passRange(cell(14,14),cell(14-x,14-y),limits));assert.equal(a,passRange(cell(0,0),cell(y,x),limits));}});
test('range rejects invalid calibration and same square',()=>{assert.throws(()=>passRange(0,1,[4,4,10,13]));assert.throws(()=>passRange(0,0,limits));});
test('pass range modifiers and tackle zones and sun stack',()=>{assert.deepEqual(['quick','short','long','bomb'].map(r=>passModifier(r,0,'nice')),[1,0,-1,-2]);assert.equal(passModifier('short',2,'sun'),-3);assert.equal(passModifier('short',2,'rain'),-2);});
test('blizzard permits only quick and short passes',()=>{assert.equal(passModifier('quick',0,'blizzard'),1);assert.equal(passModifier('short',0,'blizzard'),0);assert.throws(()=>passModifier('long',0,'blizzard'));assert.throws(()=>passModifier('bomb',0,'blizzard'));});
test('pass accuracy threshold respects natural extremes',()=>{assert.equal(passThreshold(3,'quick',0,'nice'),3);assert.equal(passThreshold(3,'bomb',0,'nice'),6);assert.equal(passThreshold(6,'quick',0,'nice'),2);assert.equal(passThreshold(1,'bomb',8,'sun'),6);});
test('inaccurate pass scatters three times and can return to target only with suitable path',()=>{const seq=[4,6,0];const target=cell(7,7);const steps=scatterPass(target,{uniform:()=>seq.shift()});assert.equal(steps.length,3);assert.equal(steps[2].to,target);assert.deepEqual(steps.map(s=>s.direction),[4,6,0]);});
test('pass scatter stops at boundary with explicit exit for throw-in',()=>{let n=0;const steps=scatterPass(cell(0,0),{uniform:()=>{n++;return 0;}});assert.equal(n,1);assert.deepEqual(steps,[{from:cell(0,0),direction:0,x:-1,y:-1,to:null}]);});
