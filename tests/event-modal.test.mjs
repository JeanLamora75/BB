import test from 'node:test';
import assert from 'node:assert/strict';
import {createEventModal} from '../app/shared/event-modal.mjs';
import {classifyRequestTarget,presentationAssets} from '../server/routes.mjs';

test('modal and its dependency are explicitly exposed with correct MIME types',()=>{
 for(const [url,file,mime] of [
  ['/app/shared/event-modal.mjs','app/shared/event-modal.mjs','text/javascript; charset=utf-8'],
  ['/src/events/illustrations.mjs','src/events/illustrations.mjs','text/javascript; charset=utf-8'],
  ['/static/roughby-event-modal.css','app/shared/event-modal.css','text/css; charset=utf-8']
 ]){
  assert.equal(classifyRequestTarget(url)?.kind,'public-asset');
  assert.deepEqual(presentationAssets[url],[file,mime]);
 }
 assert.equal(classifyRequestTarget('/src/events/private.mjs'),null);
});
test('generic modal requires an action handler before accessing the DOM',()=>{
 assert.throws(()=>createEventModal(),TypeError);
 assert.throws(()=>createEventModal({onAction:'invalid'}),TypeError);
});
// Native dialog, focus, image loading and click concurrency require real browser
// qualification. See docs/ux/world/event-modal-v1-ux.md section 6.
