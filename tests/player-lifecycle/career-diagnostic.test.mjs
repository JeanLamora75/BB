import test from 'node:test';
import assert from 'node:assert/strict';
import {careerDiagnostic} from '../../src/player-lifecycle/career-diagnostic.mjs';
const profile={cost:50000,ma:6,st:3,ag:3,av:8,skills:[],normalAccess:['G'],doubleAccess:[]};
const player={...profile,value:50000,xp:0,progression:{applied:[],pending:[]}};
test('coherent beginner has no warnings',()=>assert.deepEqual(careerDiagnostic(player,profile,[]),[]));
test('manual differences are reported without mutation',()=>{const p={...player,xp:6,ma:7,value:70000,skills:['Block']};const before=structuredClone(p);assert.equal(careerDiagnostic(p,profile,[]).length,4);assert.deepEqual(p,before);});
test('invalid history and missing profile are reported',()=>{assert.equal(careerDiagnostic({...player,progression:null},profile,[]).length,1);assert.equal(careerDiagnostic(player,null,[]).length,1);});
