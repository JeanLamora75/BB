import test from 'node:test';
import assert from 'node:assert/strict';
import {EVENT_ILLUSTRATIONS,EVENT_ILLUSTRATION_BASE,resolveEventIllustration,createEventIllustrationLoadState,eventIllustrationLoaded,eventIllustrationFailed} from '../src/events/illustrations.mjs';
import {classifyRequestTarget,presentationAssets} from '../server/routes.mjs';

test('registered event illustrations have explicit public WebP routes',()=>{
 assert.equal(Object.keys(EVENT_ILLUSTRATIONS).length,7);
 for(const [code,file] of Object.entries(EVENT_ILLUSTRATIONS)){
  const image=resolveEventIllustration(code);
  assert.equal(image.src,EVENT_ILLUSTRATION_BASE+file);
  assert.deepEqual([image.width,image.height,image.format],[1536,512,'webp']);
  assert.equal(classifyRequestTarget(image.src).kind,'public-asset');
  assert.deepEqual(presentationAssets[image.src],['assets/ui/illustrations/'+file,'image/webp',true]);
 }
});
test('unknown identifiers resolve only to the generic fallback',()=>{
 for(const code of [undefined,null,'unknown','../secret','__proto__','constructor']){
  assert.equal(resolveEventIllustration(code).code,'event_default');
 }
 assert.equal(classifyRequestTarget(EVENT_ILLUSTRATION_BASE+'unknown.webp'),null);
});
test('image loading succeeds or exhausts a finite fallback sequence',()=>{
 const initial=createEventIllustrationLoadState('travel_normal');
 assert.equal(eventIllustrationLoaded(initial,initial.src).status,'ready');
 const fallback=eventIllustrationFailed(initial,initial.src);
 assert.equal(fallback.src,initial.fallbackSrc);
 assert.equal(eventIllustrationFailed(fallback,initial.src),fallback);
 const exhausted=eventIllustrationFailed(fallback,fallback.src);
 assert.equal(exhausted.status,'unavailable');
 assert.equal(exhausted.src,null);
 assert.equal(eventIllustrationFailed(exhausted,fallback.src),exhausted);
 const unknown=createEventIllustrationLoadState('unknown');
 assert.equal(eventIllustrationFailed(unknown,unknown.src).status,'unavailable');
});
