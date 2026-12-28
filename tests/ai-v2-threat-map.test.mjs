import test from 'node:test';
import assert from 'node:assert/strict';
import {cell} from '../dist/index.js';
import {SearchBudget} from '../dist/ai/paths.js';
import {projectOpponent,buildThreatMap} from '../dist/ai/v2/threat-map.js';
const unit=(id,side,x,y,extra={})=>({id,side,cell:cell(x,y),status:'standing',activated:true,spent:3,dodgeUsed:true,leapUsed:true,player:{profile:{ma:3,ag:3,st:3,skills:[]}},...extra});
const view=()=>({side:0,attackX:25,closed:false,landing:false,scorer:null,blocked:false,turnover:false,bonus:false,activation:null,used:['blitz'],weather:'nice',ball:{kind:'held',player:0},players:[unit(0,0,10,7),unit(1,1,13,7)]});
test('opponent projection resets only opposing turn resources',()=>{
 const v=view(),before=JSON.stringify(v),p=projectOpponent(v);
 assert.equal(p.side,1);assert.equal(p.attackX,0);
 assert.deepEqual(p.used,[]);assert.equal(p.players[1].activated,false);
 assert.equal(p.players[1].spent,0);assert.equal(p.players[0].spent,3);
 assert.equal(JSON.stringify(v),before);
 assert.equal(projectOpponent({...v,bonus:true}),null);
 assert.equal(projectOpponent({...v,match:{turns:[3,8],turnsPerHalf:8}}),null);
});
test('blitz approach reserves movement point and estimates block outcomes',()=>{
 const v=view(),before=JSON.stringify(v),b=new SearchBudget(10000),m=buildThreatMap(v,b);
 assert.ok(m.blitzes.some(t=>t.target===0&&t.attacker===1&&t.approach===1));
 assert.ok(m.blitzes.every(t=>t.path.spent<5&&t.knockdown<=t.approach&&t.turnover>=1-t.approach));
 assert.equal(m.expanded,b.used);assert.equal(JSON.stringify(v),before);
});
test('zero budget reports incomplete threats',()=>{
 const m=buildThreatMap(view(),new SearchBudget(0));
 assert.equal(m.truncated,true);assert.equal(m.blitzes.length,0);
});
