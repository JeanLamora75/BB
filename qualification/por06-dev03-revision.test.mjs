import test from 'node:test';
import assert from 'node:assert/strict';
import {appearanceRevision} from '../admin/data-studio/editors/portrait-revision.mjs';
const saved={identity:{appearanceRevision:7},template:{id:'t'},components:{a:{id:'a',revision:'r'},b:null},palettes:{},markings:{scars:[],tattoos:[]}};
test('first generation starts at one, no input mutation',()=>{const cfg=structuredClone(saved);assert.equal(appearanceRevision(cfg,null).identity.appearanceRevision,1);assert.equal(cfg.identity.appearanceRevision,7);});
test('unchanged appearance ignores JSON property ordering and submitted revision',()=>{const cfg={...structuredClone(saved),identity:{appearanceRevision:1},components:{b:null,a:{revision:'r',id:'a'}}};assert.equal(appearanceRevision(cfg,saved).identity.appearanceRevision,7);});
test('each native appearance field changes saved revision exactly once',()=>{for(const key of ['template','components','palettes','markings']){const cfg=structuredClone(saved);cfg[key]={changed:true};let next=appearanceRevision(cfg,saved);assert.equal(next.identity.appearanceRevision,8);assert.equal(appearanceRevision(next,saved).identity.appearanceRevision,8);}});
test('reverting appearance returns saved revision, nonappearance metadata does not increment',()=>{const cfg={...structuredClone(saved),identity:{appearanceRevision:8},generation:{seed:'other'}};assert.equal(appearanceRevision(cfg,saved).identity.appearanceRevision,7);});
test('invalid revision or historical baseline is not silently repaired',()=>{for(const cfg of [null,{}, {identity:{appearanceRevision:0}}, {identity:{appearanceRevision:'1'}}])assert.deepEqual(appearanceRevision(cfg,saved),cfg);assert.deepEqual(appearanceRevision(saved,{legacy:true}),saved);});
