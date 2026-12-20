import test from 'node:test';
import assert from 'node:assert/strict';
import {effectivePlayer,hasActiveTrainingBonus,assertTrainingAvailability,expireTrainingBonuses,pruneExpiredHourlyEffects} from '../../server/club/active-effects.mjs';
import {buildMatchRosterSnapshot,prepareTrainingExpiration} from '../../server/club/match-effects.mjs';
const now=Date.parse('2026-01-01T12:00:00Z');
const bonus={code:'training_st',origin:'training',target:'character',type:'stat_delta',metric:'st',delta:1,modality:'matches',remaining:1};
const equipment={...bonus,code:'equipment_st',origin:'equipment',modality:'equipment',remaining:null};
const medical={code:'medical',origin:'training',target:'character',type:'medical_unavailability',modality:'hours',remaining:null,expires_at:new Date(now+7200000).toISOString()};
const player=(active_effects=[],id='p1')=>({id,club_id:'c1',status:'active',ma:6,st:3,ag:3,av:8,fatigue:15,morale:70,reputation:10,skills:[],injury_code:'light',active_effects});
test('training bonus affects effective stats without changing base',()=>{
 const p=player([bonus,equipment]);const result=effectivePlayer(p,now);
 assert.equal(result.st,3);assert.equal(result.effective.st,5);assert.equal(p.active_effects.length,2);
});
test('all three training metrics block eligibility, equipment alone does not',()=>{
 for(const metric of ['ma','st','ag'])assert.throws(()=>assertTrainingAvailability(player([{...bonus,metric}]),now),{code:'active_training_bonus'});
 assert.equal(hasActiveTrainingBonus(player([equipment]),now),false);
 assert.doesNotThrow(()=>assertTrainingAvailability(player([equipment]),now));
});
test('medical expiry is exact and preserves injury',()=>{
 const p=player([medical,equipment]);
 assert.throws(()=>assertTrainingAvailability(p,now+7199999),{code:'player_unavailable'});
 assert.doesNotThrow(()=>assertTrainingAvailability(p,now+7200000));
 const next=pruneExpiredHourlyEffects(p,now+7200000);
 assert.deepEqual(next.active_effects,[equipment]);assert.equal(next.injury_code,'light');
 assert.deepEqual(pruneExpiredHourlyEffects(next,now+7200000),next);
});
test('match expiration removes only training bonuses',()=>{
 const p=player([bonus,equipment,medical]);const next=expireTrainingBonuses(p);
 assert.deepEqual(next.active_effects,[equipment,medical]);assert.equal(p.active_effects.length,3);
 assert.deepEqual(expireTrainingBonuses(next),next);
});
test('snapshot and expiration cover the supplied entire roster',()=>{
 const roster=[player([bonus]),player([equipment],'p2'),player([bonus],'p3')];
 const snapshot=buildMatchRosterSnapshot('c1',roster,now);
 assert.equal(snapshot.players.length,3);assert.equal(snapshot.players[0].characteristics.st,4);
 assert.deepEqual(prepareTrainingExpiration('c1',roster),[{player_id:'p1',active_effects:[]},{player_id:'p3',active_effects:[]}]);
 assert.throws(()=>prepareTrainingExpiration('other',roster));
});

test('temporary training injury disappears at expiry without removing independent injury',()=>{
 const p=player([{...medical,injury_code:'bruise'},equipment]);
 assert.deepEqual(effectivePlayer(p,now).temporary_injuries,[{code:'bruise',expires_at:medical.expires_at}]);
 const healed=effectivePlayer(p,now+7200000);
 assert.deepEqual(healed.temporary_injuries,[]);
 assert.equal(healed.injury_code,'light');
 assert.equal(healed.medically_unavailable,false);
 assert.equal(effectivePlayer({...p,injury_until:new Date(now+10800000).toISOString()},now+7200000).medically_unavailable,true);
});
