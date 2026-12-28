import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,CELLS} from '../dist/index.js';
import {buildTacticalMap} from '../dist/ai/v2/tactical-map.js';
import {mirrorCell,mirrorGeometryInput,mirrorGeometry,canonicalGeometry} from '../dist/ai/v2/tactical-symmetry.js';
const view={side:0,attackX:25,players:[{id:0,side:0,cell:cell(0,0),status:'standing'},{id:1,side:0,cell:cell(1,1),status:'prone'},{id:16,side:1,cell:cell(2,1),status:'standing'},{id:17,side:1,cell:null,status:'standing'}]};
for(const longitudinal of [false,true])for(const transverse of [false,true])for(const swapSides of [false,true]){
 const s={longitudinal,transverse,swapSides};
 test('geometry symmetry '+JSON.stringify(s),()=>{
  for(let i=0;i<CELLS;i++)assert.equal(mirrorCell(mirrorCell(i,s),s),i);
  const mirrored=mirrorGeometryInput(view,s);
  assert.deepEqual(mirrorGeometryInput(mirrored,s),view);
  assert.deepEqual(mirrorGeometry(buildTacticalMap(view),s),buildTacticalMap(mirrored));
  assert.equal(canonicalGeometry(view).key,canonicalGeometry(mirrored).key);
 });
}
