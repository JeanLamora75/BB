import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeName,validateNames,similarNames,listNames,readNames,nameAvailability} from '../../src/data-studio/services/world-population-names.mjs';
test('normalisation et validation des doublons',()=>{assert.equal(normalizeName('The Éagle-Fang'),'eaglefang');assert.throws(()=>validateNames(['Eagle Fang','The Eagle-Fang']),/Doublon/);assert.throws(()=>validateNames([null]),/Nom invalide/);assert.deepEqual(validateNames([' Eagle Fang ']),['Eagle Fang']);});
test('similarités sans blocage des noms distincts',()=>{assert.deepEqual(similarNames('Iron Tower',['Iron Towers','Graoully','Iron Tower']),['Iron Towers']);});
test('les dix bibliothèques sont valides et distinctes',async()=>{const all=await listNames();assert.equal(all.length,10);const names=all.flatMap(x=>x.names.map(normalizeName));assert.equal(new Set(names).size,names.length);assert.ok(all.find(x=>x.id==='teams/generic').names.includes('Eagle Fang'));});
test('identifiant non autorisé',async()=>{await assert.rejects(readNames('../profiles/power'),/inconnu/);});

test('disponibilité globale sans double comptage',()=>{const result=nameAvailability([{id:'teams/generic',names:['Eagle Fang','Graoully']}],['The Eagle-Fang','Eagle Fang'],2);assert.deepEqual(result,{unresolved:2,libraries:[{id:'teams/generic',usedNames:['Eagle Fang'],used:1,available:1}]});});
