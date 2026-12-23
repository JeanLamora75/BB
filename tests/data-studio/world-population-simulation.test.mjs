import test from 'node:test';
import assert from 'node:assert/strict';
import {drawObjective,simulateLocality,summarizeSimulation} from '../../src/data-studio/services/world-population-simulation.mjs';
const rule=(min,max=min,probability=100)=>({min,max,probability});
const profile={places:{stadium:rule(1),tavern:rule(1),shop:rule(1,2,0)},bots:{min:1,max:1,powerProfile:'standard',raceWeights:{human:1}}};
test('socle et probabilités',()=>{assert.equal(drawObjective(rule(1,3),true,()=>2),3);assert.equal(drawObjective(rule(1,2,0)),0);assert.equal(drawObjective(rule(1,2,50),false,()=>99),0);assert.throws(()=>drawObjective(rule(0),true));});
test('complément sans compensation entre localités',()=>{const a=simulateLocality({id:'a',places:{stadium:4,tavern:1},bots:2},profile),b=simulateLocality({id:'b',places:{},bots:0},profile);assert.equal(a.places.stadium.missing,0);assert.equal(b.places.stadium.missing,1);assert.deepEqual(summarizeSimulation([a,b],16),{localities:2,places:{stadium:1,tavern:1,shop:0},bots:1,players:16});});
test('objectif supérieur sans plafond métier',()=>{assert.equal(drawObjective(rule(500000000000000,500000000000001),true,()=>1),500000000000001);});
