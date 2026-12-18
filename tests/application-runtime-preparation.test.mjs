import {test} from 'node:test';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {selectPortraitPython,prepareWorld} from '../scripts/app-runtime-preparation.mjs';
const root=resolve('test fixture BB');
test('Windows uses only BB/python even if legacy directories or stale environment exist',()=>{
 const first=join(root,'python','python.exe'),second=join(root,'.bb-portrait-runtime','python-3.12.10-gfx-v2-h04-studio-amd64','python.exe');
 assert.equal(selectPortraitPython(root,{platform:'win32',env:{},exists:()=>true}),first);
 assert.equal(selectPortraitPython(root,{platform:'win32',env:{},exists:p=>p===second}),null);
 assert.equal(selectPortraitPython(root,{platform:'win32',env:{BB_PORTRAIT_PYTHON:second},exists:p=>p===first}),first);
 assert.equal(selectPortraitPython(root,{platform:'win32',env:{BB_PORTRAIT_PYTHON:second},exists:p=>p===second}),null);
 assert.equal(selectPortraitPython(root,{platform:'linux',env:{},exists:()=>false}),'python3');
 assert.equal(selectPortraitPython(root,{platform:'linux',env:{BB_PORTRAIT_PYTHON:'custom'},exists:()=>false}),'custom');
});
test('World build runs local TypeScript then existing presentation builder',async()=>{
 const steps=[];await prepareWorld(root,{exists:()=>true,run:async(args,options)=>steps.push({args,root:options.root})});
 assert.deepEqual(steps,[
 {args:[join(root,'node_modules','typescript','bin','tsc'),'-p','tsconfig.json','--noEmitOnError'],root},
 {args:[join(root,'scripts','world','runtime','build-presentation.mjs')],root}]);
});
test('failed or cancelled World compile does not copy stale presentation',async()=>{
 let runs=0;await assert.rejects(prepareWorld(root,{exists:()=>true,run:async()=>{runs++;throw Error('compile failed');}}),/compile failed/);assert.equal(runs,1);
 runs=0;const controller=new AbortController();await prepareWorld(root,{exists:()=>true,signal:controller.signal,run:async()=>{runs++;controller.abort();}});assert.equal(runs,1);
 await assert.rejects(prepareWorld(root,{exists:()=>false,run:async()=>{throw Error('unexpected');}}),{code:'WORLD_COMPILER_MISSING'});
});
