import test from 'node:test';
import assert from 'node:assert/strict';
import {selectClubName,makeClubIdentity} from '../server/club/initialization.mjs';
test('race prioritaire, noms existants exclus, secours générique',()=>{assert.equal(selectClubName(['The Wolves','Eagle Fang'],['Iron Tower'],['wolves'],()=>0),'Eagle Fang');assert.equal(selectClubName(['The Wolves'],['Iron Tower'],['wolves'],()=>0),'Iron Tower');assert.throws(()=>selectClubName(['Wolves'],['Iron Tower'],['wolves','iron tower']),/épuisés/);});
test('identité réelle issue du référentiel',async()=>{const identity=await makeClubIdentity({label:'Kennewick'},'orc');assert.ok(identity.name);assert.equal(identity.shortName.length,3);});
