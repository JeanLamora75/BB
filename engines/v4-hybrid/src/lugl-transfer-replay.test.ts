import {test} from "node:test";
import assert from "node:assert/strict";
import {luglPassDistribution} from "./lugl-transfer-replay.js";
test("native pass categories cover all faces and retain natural six",()=>{
 for(let pa=2;pa<=6;pa++)for(let band=0;band<=3;band++)for(let tz=0;tz<=8;tz++){
  const p=luglPassDistribution(pa,band,tz);
  assert.ok(Math.abs(p.reduce((a,b)=>a+b,0)-1)<1e-6);
  assert.ok(p[0]!>=Math.fround(1/6)&&p[2]!>=Math.fround(1/6));
 }
});
test("native short pass category order and modified fumble",()=>{
 const p=luglPassDistribution(3,0,0);
 assert.ok(Math.abs(p[0]!-1/6)<1e-6);
 assert.ok(Math.abs(p[1]!-1/6)<1e-6);
 assert.ok(Math.abs(p[2]!-4/6)<1e-6);
 const q=luglPassDistribution(3,2,1);
 assert.ok(Math.abs(q[0]!-3/6)<1e-6);
});
