import test from 'node:test';
import assert from 'node:assert/strict';
import {NarrativeStatus,PresentationMode,ExecutionMode,presentationMode,createNarrativeState} from '../server/events/narrative-state.mjs';

test('historical configurations remain legacy',()=>{
 assert.equal(presentationMode(),PresentationMode.LEGACY);
 assert.equal(presentationMode({}),PresentationMode.LEGACY);
 assert.equal(presentationMode({presentationMode:'immersive'}),PresentationMode.IMMERSIVE);
 assert.throws(()=>presentationMode({presentationMode:'unknown'}),TypeError);
});
test('narrative initialization is independent and serializable',()=>{
 const a=createNarrativeState({opening:true,now:0});
 const b=createNarrativeState({now:0});
 assert.equal(a.status,NarrativeStatus.OPENING);
 assert.equal(b.status,NarrativeStatus.RESOLVING);
 assert.equal(a.executionMode,ExecutionMode.MANUAL);
 assert.equal(a.version,0);
 assert.equal(a.lastSeenAt,'1970-01-01T00:00:00.000Z');
 a.decisions.push('example');
 assert.deepEqual(b.decisions,[]);
 assert.deepEqual(JSON.parse(JSON.stringify(a)),a);
 assert.throws(()=>createNarrativeState(),TypeError);
});
