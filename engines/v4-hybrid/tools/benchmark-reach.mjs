import {performance} from "node:perf_hooks";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const root=resolve(process.argv[2]);
const {calculateReach,calculateReachAlternatives}=await import(pathToFileURL(resolve(root,"reach.js")));
const {ReachCache}=await import(pathToFileURL(resolve(root,"reach-cache.js")));
const actor={id:"actor",side:0,position:{x:7,y:5},posture:"standing",ma:5,st:3,ag:3,av:8,skills:["Dodge","Sure Feet"],used:false};
const enemy=(x,y,i)=>({...actor,id:"enemy"+i,side:1,position:{x,y},skills:[]});
const board={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[2,2],ball:{kind:"offPitch"},players:[actor]};
const cases={empty:board,dense:{...board,players:[actor,...[[7,6],[8,5],[9,7],[5,4]].map(([x,y],i)=>enemy(x,y,i))]}};
function measure(fn,n){const samples=[];for(let i=0;i<n;i++){const t=performance.now();fn();samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);return {medianMs:samples[Math.floor(n/2)],p95Ms:samples[Math.ceil(n*.95)-1]};}
for(const [scenario,match] of Object.entries(cases))for(const [engine,compute] of [["lugl",calculateReach],["drefsante",calculateReachAlternatives]]){
 const cache=new ReachCache();const cold=()=>compute(match,actor);cold();const expected=cache[engine](match,actor.id);
 const uncached=measure(cold,10);
 const cached=measure(()=>{if(cache[engine](match,actor.id)!==expected)throw Error("cache miss");},1000);
 cache.invalidate(match);if(cache[engine](match,actor.id)===expected)throw Error("invalidation failed");
 console.log(JSON.stringify({scenario,engine,uncached,cached,heapUsedBytes:process.memoryUsage().heapUsed}));
}
