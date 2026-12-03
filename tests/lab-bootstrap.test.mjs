import test from 'node:test';
import assert from 'node:assert/strict';
import {blockInterval,BOOTSTRAP_REPLICATES} from '../dist/lab/bootstrap.js';
import {campaignPlan,summarizeCampaign} from '../dist/lab/campaign.js';
const fixture=(c,d)=>({id:c.id,status:'success',score:d===0?[1,1]:c.candidateSide===0?(d>0?[2,0]:[0,2]):(d>0?[0,2]:[2,0]),turns:[8,8],expanded:100,turnovers:[1,2],touchdowns:[1,1],frames:10,fingerprint:'a'.repeat(64),manifestHash:'b'.repeat(64)});
const plan=(pairs=['HH','OO','EE'],blocks=5)=>campaignPlan({pairs,comparisons:['BA'],masterSeed:17,blocks});
test('L07-D bootstrap deterministic, constant and bounded samples',()=>{
 assert.equal(blockInterval([1,1,1,1],17),null);
 assert.throws(()=>blockInterval([0,1,2,3,NaN],17));
 const a=blockInterval([0,0,0,0,0],17);
 assert.equal(a.lower,0);assert.equal(a.upper,0);assert.equal(a.estimate,0);assert.equal(a.replicates,BOOTSTRAP_REPLICATES);
 const b=blockInterval([-1,-.5,0,.5,1],17);
 assert.deepEqual(b,blockInterval([-1,-.5,0,.5,1],17));
 assert.equal(b.estimate,0);assert.ok(b.lower<0&&b.upper>0);assert.ok(b.lower>=-1&&b.upper<=1);
});
test('L07-D paired mirror cancels opposing outcomes within each block',()=>{
 const p=plan();
 const r=p.cases.map(c=>fixture(c,c.pair==='HH'?(c.block%2?1:-1):c.pair==='OO'?(c.block%2?-1:1):0));
 const s=summarizeCampaign(p,r);
 assert.equal(s.mirror[0].completeBlocks,5);assert.equal(s.mirror[0].estimate,0);
 assert.equal(s.mirror[0].interval.lower,0);assert.equal(s.mirror[0].interval.upper,0);
 assert.ok(s.cells[0].analysis.interval.lower<0);
 assert.deepEqual(s,summarizeCampaign(p,[...r].reverse()));
});
test('L07-D incomplete blocks suppress inference, including missing mirror pairs',()=>{
 const p=plan(),r=p.cases.map(c=>fixture(c,1));
 const complete=summarizeCampaign(p,r);
 assert.equal(complete.mirror[0].estimate,1);assert.equal(complete.mirror[0].interval.lower,1);
 const missing=summarizeCampaign(p,r.slice(1));
 assert.equal(missing.mirror[0].interval,null);assert.equal(missing.mirror[0].estimate,null);assert.equal(missing.mirror[0].completeBlocks,4);
 const fail={id:r[0].id,status:'failure',error:'fixture',phase:null,step:null,partial:null,diagnostics:[]};
 assert.equal(summarizeCampaign(p,[fail,...r.slice(1)]).mirror[0].reason,'incomplete');
 const q=plan(['HH'],1),small=summarizeCampaign(q,q.cases.map(c=>fixture(c,1)));
 assert.equal(small.cells[0].analysis.estimate,1);assert.equal(small.cells[0].analysis.interval,null);
 assert.equal(small.cells[0].analysis.reason,'insufficient-blocks');assert.equal(small.mirror[0].reason,'missing-mirror-pairs');
});
