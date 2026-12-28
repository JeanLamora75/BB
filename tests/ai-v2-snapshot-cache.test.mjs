import test from 'node:test';
import assert from 'node:assert/strict';
import {SnapshotCache} from '../dist/ai/v2/snapshot-cache.js';
import {SearchBudget} from '../dist/ai/paths.js';
const view={side:0,attackX:25,weather:'nice',ball:{kind:'loose',cell:10},players:[],used:[],blocked:false,closed:false,landing:false,scorer:null,activation:null,bonus:false,bonusEligible:[],turnover:false,blitzDone:false,teamRerollAvailable:true};
test('exact input and allowance reuse',()=>{const c=new SnapshotCache();const a=c.snapshot(view,new SearchBudget(100),10);const b=c.snapshot(structuredClone(view),new SearchBudget(100),10);assert.equal(a,b);assert.equal(c.usage().hits,1);});
test('changed state and allowance miss',()=>{const c=new SnapshotCache();c.snapshot(view,new SearchBudget(100),10);c.snapshot({...view,teamRerollAvailable:false},new SearchBudget(100),10);c.snapshot(view,new SearchBudget(101),10);assert.equal(c.usage().misses,3);});
test('bounded cache and explicit invalidation',()=>{const c=new SnapshotCache(1);c.snapshot(view,new SearchBudget(100),10);c.snapshot(view,new SearchBudget(100),11);assert.equal(c.usage().entries,1);assert.equal(c.usage().evictions,1);c.clear();assert.equal(c.usage().entries,0);});
test('zero capacity disables admission',()=>{const c=new SnapshotCache(0);c.snapshot(view,new SearchBudget(100),10);assert.equal(c.usage().entries,0);});
