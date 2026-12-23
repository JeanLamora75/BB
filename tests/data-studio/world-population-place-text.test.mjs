import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlaceNamePool,placeDescription} from '../../src/data-studio/services/world-population-place-text.mjs';
test('réservation sans doublon et restitution',()=>{const p=createPlaceNamePool([{id:'establishments/stadium',names:['The Wolves','Iron Arena','Stone Field']}],{unresolved:0,libraries:[{usedNames:['wolves']}]},{draw:()=>0});const a=p.take('stadium'),b=p.take('stadium');assert.notEqual(a,b);assert.throws(()=>p.take('stadium'),/épuisé/);assert.equal(p.release(a),true);assert.equal(p.take('stadium'),a);});
test('noms non résolus bloquants et description renouvelable',()=>{assert.throws(()=>createPlaceNamePool([],{unresolved:1,libraries:[]}));const a=placeDescription('tavern',{draw:()=>0});assert.notEqual(placeDescription('tavern',{draw:()=>0,previous:a}),a);});
