import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const {luglBlockDistribution}=await import(pathToFileURL(resolve(process.argv[2])).href);
const native=readFileSync(process.argv[3],"utf8").trim().split(/\r?\n/);
const bits=p=>{const a=new DataView(new ArrayBuffer(4));a.setFloat32(0,p);return a.getUint32(0).toString(16).padStart(8,"0");};
const actual=[];
for(let mask=0;mask<16;mask++)for(const [st,ds] of [[3,3],[4,3],[7,3],[3,4],[3,7]]){
 const a={skills:[...(mask&1?["Block"]:[]),...(mask&8?["Tackle"]:[])]};
 const d={skills:[...(mask&2?["Block"]:[]),...(mask&4?["Dodge"]:[])]};
 const count=st===ds?1:Math.max(st,ds)>2*Math.min(st,ds)?3:2;
 for(const {effect:e,probability:p} of luglBlockDistribution(a,d,count,st>=ds))actual.push([mask,st,ds,+e.attackerDown,+e.defenderDown,+e.push,bits(p)].join("|"));
}
let errors=0;for(let i=0;i<Math.max(native.length,actual.length);i++)if(native[i]!==actual[i]){if(errors++<10)console.error(i,native[i],actual[i]);}
console.log("80 configurations",native.length,"native rows",actual.length,"V4 rows",errors,"differences");if(errors)process.exitCode=1;
