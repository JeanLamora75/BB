import test from 'node:test';
import assert from 'node:assert/strict';
import { cell } from '../dist/index.js';
import { analyzeThreat } from '../dist/ai/v2/defense.js';
const view=(x,attackX=25)=>({side:0,attackX,bonus:false,ball:{kind:'held',player:16},
 players:[{id:16,side:1,cell:cell(x,7),status:'standing',player:{profile:{ma:6,skills:[]}}}],
 match:{half:1,turns:[7,6],score:[0,0],turnsPerHalf:8}});
test('V2 identifies optimistic immediate scoring threat in both directions',()=>{
 for(const v of [view(5),view(20,0)]){const t=analyzeThreat(v);assert.equal(t.distance,5);assert.equal(t.urgency,'immediate');assert.equal(t.opponentTurnsRemaining,2);}
});
test('V2 distinguishes distant threat and exhausted opponent turns',()=>{
 const v=view(20);assert.equal(analyzeThreat(v).urgency,'beyond-horizon');
 v.match.turns=[8,8];assert.equal(analyzeThreat(v).urgency,'beyond-horizon');
});
test('V2 identifies covered forward squares and adjacent defenders',()=>{
 const v=view(5);v.players.push({id:0,side:0,cell:cell(4,7),status:'standing'});
 const t=analyzeThreat(v);assert.deepEqual(t.adjacentDefenders,[0]);assert.equal(t.uncoveredForwardCells.length,0);
});
test('V2 does not invent an enemy carrier',()=>{
 assert.equal(analyzeThreat({...view(5),ball:{kind:'loose',cell:cell(5,7)}}),null);
});
