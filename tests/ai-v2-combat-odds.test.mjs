import test from 'node:test';
import assert from 'node:assert/strict';
import {blockDistribution} from '../dist/ai/v2/combat-odds.js';
const plan=(dice,chooser)=>({dice,chooser,attackerStrength:3,defenderStrength:3,offensive:[],defensive:[]});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
test('one die without skills',()=>{const d=blockDistribution(plan(1,0),[],[],0);near(d.safeKnockdown.maximum,2/6);near(d.turnover.minimum,2/6);});
test('two dice preserve choice bounds',()=>{const d=blockDistribution(plan(2,1),[],[],0);near(d.safeKnockdown.minimum,1/9);near(d.safeKnockdown.maximum,5/9);assert.equal(d.attackerChooses,false);});
test('three dice retain all probability mass',()=>{const d=blockDistribution(plan(3,0),[],[],0);assert.equal(d.rolls.length,216);near(d.rolls.reduce((s,r)=>s+r.probability,0),1);});
