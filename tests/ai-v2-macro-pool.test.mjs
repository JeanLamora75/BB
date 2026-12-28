import test from 'node:test';
import assert from 'node:assert/strict';
import {diversifyMacros,buildMacroPool} from '../dist/ai/v2/macro-pool.js';
const move=(player,at,outcomes=[],success=1)=>({kind:'move',player,path:{player,destination:at,steps:[{kind:'step',to:at}],spent:1,success,hasBall:outcomes.includes('touchdown')},movementCost:1,movementSuccess:success,destination:null,searchTruncated:false,terminalCost:0,resource:null,outcomes});
const end={kind:'end-turn',reason:'choice'};
test('deduplication, scoring reservation and actor diversity',()=>{
 const a=move(0,25,['touchdown'],.5),b=move(0,24),c=move(1,30);
 const r=diversifyMacros([a,b,b,c,end,end],2);
 assert.deepEqual(r.actions,[a,c,end]);assert.equal(r.diagnostics.duplicates,2);assert.equal(r.diagnostics.omitted,1);assert.equal(r.diagnostics.actorsSelected,2);
});
test('zero allowance preserves end turn and invalid limits rejected',()=>{
 assert.deepEqual(diversifyMacros([move(0,1),end],0).actions,[end]);
 assert.throws(()=>diversifyMacros([], -1));
});
test('family diversity precedes repeated targets',()=>{
 const a=move(0,1),b=move(0,2),c={...move(0,3),kind:'blitz',target:4,resource:'blitz',terminalCost:1};
 const r=diversifyMacros([a,b,c,end],2);
 assert.equal(new Set(r.actions.map(a=>a.kind)).size,3);
});
test('blocked context does not invent end turn; turnover does',()=>{
 const v={side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:true,turnover:false,bonus:false,activation:null,used:[],teamRerollAvailable:false,ball:{kind:'loose',cell:0},players:[]};
 const pool={entries:[],diagnostics:{searchTruncated:true,selectionTruncated:false,unknownCells:10}};
 assert.equal(buildMacroPool(v,pool).actions.length,0);
 const r=buildMacroPool({...v,blocked:false,turnover:true},pool,0);
 assert.deepEqual(r.actions,[{kind:'end-turn',reason:'turnover'}]);assert.equal(r.diagnostics.unknownCells,10);
});
