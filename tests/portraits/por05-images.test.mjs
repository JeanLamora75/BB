import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {customVariant,prepareNeutral} from '../../src/portraits/por05-images.mjs';
import {profiles} from '../../src/portraits/por05-contract.mjs';
test('all neutral variants and personalized proportions',async()=>{
 const neutral=await prepareNeutral();
 const source=await sharp({create:{width:80,height:40,channels:3,background:'red'}}).png().toBuffer();
 const original=Buffer.from(source);
 for(const p of profiles()){
  for(const bytes of [neutral(p),(await customVariant(source,p)).bytes]){
   const m=await sharp(bytes).metadata();assert.equal(m.width,p.size);assert.equal(m.height,p.size);assert.equal(m.format,p.format);assert.ok(m.hasAlpha);
  }
  const {data,info}=await sharp((await customVariant(source,p)).bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(data[3],0);assert.equal(data[((p.size/2)*info.width+p.size/2)*4+3],255);
 }
 assert.deepEqual(source,original);
});
test('reject SVG and invalid bytes',async()=>{
 for(const b of [Buffer.from('bad'),Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>')])await assert.rejects(customVariant(b,profiles()[0]),{code:'CUSTOM_INVALID'});
});
