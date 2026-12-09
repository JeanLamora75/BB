import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MapCamera } from '../dist/world/camera.js';
import { renderMap, fullTarget } from '../lab/world/renderer.mjs';

class Element {
  children = []; dataset = {}; style = {}; attributes = new Map();
  classList = { add() {} };
  setAttribute(k,v) { this.attributes.set(k,String(v)); }
  append(...nodes) { for (const n of nodes) { n.remove(); n.parent = this; this.children.push(n); } }
  replaceChildren(...nodes) { for(const n of [...this.children]) n.remove(); this.append(...nodes); }
  remove() { if(this.parent) { this.parent.children.splice(this.parent.children.indexOf(this),1); this.parent = null; } }
  insertBefore(node, ref) { node.remove(); node.parent = this; this.children.splice(ref ? this.children.indexOf(ref) : this.children.length,0,node); }
}
function fixture() {
  globalThis.document = { createElementNS: () => new Element(), createElement: () => new Element() };
  const surface = { rings: [[{x:0,y:0},{x:400,y:0},{x:400,y:400},{x:0,y:400}]] };
  const bounds = {x:0,y:0,width:400,height:400}, region = {regionId:'R01', surfaceIds:['S1'], geometryBounds:bounds};
  const repository = {getRegions:()=>[region],getRegion:()=>region, getSurface:()=>surface, getDestinationsForRegion:()=>[{id:'D1',x:200,y:200,category:'M',americanName:'Ville'}], getDestination:()=>({americanName:'Ville'})};
  let access = 'accessible', view = {kind:'region',regionId:'R01'}, camera = new MapCamera(bounds,{width:400,height:400},'region');
  const navigation = { getState:()=>({view,camera}),getRegions:()=>[{regionId:'R01',access}], getDestinationsForRegion:()=>[{destinationId:'D1',access}] };
  return {geometry:new Element(),markers:new Element(),repository,navigation, zoom(){camera=camera.zoomAt({x:200,y:200},2)}, world(){view={kind:'world'};camera=new MapCamera(bounds,{width:400,height:400},'world')}, lock(){access='locked'}, destination(){view={kind:'destination',regionId:'R01',destinationId:'D1'}}};
}
function draw(f) { return renderMap(f.geometry,f.markers,f.repository,f.navigation); }
test('camera changes reuse geometry and marker DOM nodes, updating only positions and transform',()=>{
  const f=fixture();draw(f);const layer=f.geometry.children[0], path=layer.children[0], marker=f.markers.children[0], matrix=layer.attributes.get('transform');
  f.zoom();draw(f);assert.equal(f.geometry.children[0],layer);assert.equal(layer.children[0],path);assert.equal(f.markers.children[0],marker);assert.notEqual(layer.attributes.get('transform'),matrix);
});
test('world access changes retain geometry and update region class',()=>{
  const f=fixture();f.world();draw(f);const layer=f.geometry.children[0], region=layer.children[0],path=region.children[0];
  f.lock();draw(f);assert.equal(f.geometry.children[0],layer);assert.equal(region.children[0],path);assert.equal(region.attributes.get('class'),'region region-locked');
});
test('destination view retains regional paths but replaces interactive marker with selected display',()=>{
  const f=fixture();draw(f);const layer=f.geometry.children[0],marker=f.markers.children[0];f.destination();draw(f);assert.equal(f.geometry.children[0],layer);assert.notEqual(f.markers.children[0],marker);assert.equal(f.markers.children[0].attributes.get('aria-hidden'),'true');
});
test('clipped marker targets are excluded from map labels and retain panel fallback',()=>{
  const item = {anchor:{x:22,y:22},radius:22}, viewport = {width:100,height:100};
  assert.equal(fullTarget(item,viewport),true);
  assert.equal(fullTarget({...item,anchor:{x:21,y:22}},viewport),false);
  assert.equal(fullTarget({...item,anchor:{x:79,y:78}},viewport),false);
});
