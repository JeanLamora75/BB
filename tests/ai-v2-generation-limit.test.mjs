import test from 'node:test';
import assert from 'node:assert/strict';
import {diversifyMacros,buildMacroPool} from '../dist/ai/v2/macro-pool.js';
const end={kind:'end-turn',reason:'choice'};
const move=(player,outcomes,progress)=>({kind:'move',player,path:{player,destination:player+10,steps:[],spent:1,success:1,hasBall:outcomes.length>0},movementCost:1,movementSuccess:1,terminalCost:0,resource:null,outcomes,destination:{candidate:{progress}},searchTruncated:false});
test('scoring and recovery reserved before ordinary moves',()=>{const td=move(2,['touchdown'],1),recover=move(3,['recover'],0);const r=diversifyMacros([move(0,[],1),move(1,[],0),td,recover,end],2);assert.deepEqual(r.actions,[td,recover,end]);});
test('end turn outside zero active quota',()=>assert.deepEqual(diversifyMacros([move(0,[],1),end],0).actions,[end]));
test('distinct movement families survive before repeats',()=>{const r=diversifyMacros([move(0,[],1),move(1,[],1),move(2,[],-1),move(3,[],0)],3);assert.equal(r.diagnostics.familiesSelected,3);});
test('invalid terminal generation limit rejected even on empty board',()=>{const view={side:0,attackX:25,weather:'nice',ball:{kind:'loose',cell:10},players:[],used:[],blocked:false,closed:false,landing:false,scorer:null,activation:null,bonus:false,bonusEligible:[],turnover:false,blitzDone:false,teamRerollAvailable:true};const pool={entries:[],diagnostics:{searchTruncated:false,selectionTruncated:false,unknownCells:0}};assert.throws(()=>buildMacroPool(view,pool,10,undefined,-1),RangeError);});
