import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readPopulationProfiles,validateProfiles} from '../../src/data-studio/services/world-population-profiles.mjs';
test('initial profiles and mandatory minima',async()=>{const {population,power}=await readPopulationProfiles();const p=structuredClone(population);p[0].places.stadium.min=0;assert.throws(()=>validateProfiles('population',p,power.map(x=>x.id)));p[0].places.stadium.min=1;p[0].bots.max=500;assert.doesNotThrow(()=>validateProfiles('population',p,power.map(x=>x.id)));p[0].bots.powerProfile='unknown';assert.throws(()=>validateProfiles('population',p,power.map(x=>x.id)));});
test('reject unsupported sports parameters',()=>assert.throws(()=>validateProfiles('power',[{id:'x',label:'X',malePercent:100,rarity:5}])));
