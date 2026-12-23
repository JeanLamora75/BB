import test from 'node:test';
import assert from 'node:assert/strict';
import {createBotIdentityFactory} from '../../src/data-studio/services/world-population-bots.mjs';
import {defaultClubConfig} from '../../server/club/config.mjs';
test('identités BOT sans manager, noms réservés et repli générique',()=>{const factory=createBotIdentityFactory([{id:'teams/orc',names:['The Wolves','Iron Orcs']},{id:'teams/generic',names:['Eagle Fang']}],['wolves'],{shapes:[{id:'a'}],motifs:[{id:'b'}],emblems:[{id:'c'}]},defaultClubConfig());const a=factory('BB-D0001','orc'),b=factory('BB-D0002','orc');assert.equal(a.name,'Iron Orcs');assert.equal(b.name,'Eagle Fang');assert.equal(a.managerId,null);assert.equal(a.homeDestinationId,'BB-D0001');assert.equal(a.treasury,100000);assert.notEqual(a.clubId,b.clubId);assert.throws(()=>factory('BB-D0003','orc'),/épuisés/);});
