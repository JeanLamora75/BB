import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const {generateLuglCandidates}=await import(pathToFileURL(resolve(process.argv[2])).href);
const fixture=readFileSync(process.argv[3],"utf8");
const native=readFileSync(process.argv[4],"utf8").trim().split(/\r?\n/);
const bits=p=>{const a=new DataView(new ArrayBuffer(4));a.setFloat32(0,p);return a.getUint32(0).toString(16).padStart(8,"0");};
const scenarios=new Map();let scene;
for(const line of fixture.split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!x.startsWith("#"))){
 const f=line.split("|");
 if(f[0]==="S"){
  const [,name,side,kind,a,b,snow,over,blitz,pass,handoff]=f;
  const ball=kind==="held"?{kind:"carried",playerId:a}:kind==="loose"?{kind,position:{x:+a,y:+b}}:{kind:"offPitch"};
  const match={width:26,height:15,half:1,activeSide:+side,turns:[1,1],score:[0,0],rerolls:[2,2],players:[],ball};
  scene={name,turn:{match,resources:{blitz:blitz==="0",pass:pass==="0",handoff:handoff==="0",foul:true},activation:null},options:{blizzard:snow==="1",gameOver:over==="1"}};
 }else if(f[0]==="P"){
  const [,id,x,y,ma,st,ag,posture,used,distracted,skills]=f;
  scene.turn.match.players.push({id,side:+id<11?0:1,position:{x:+x,y:+y},ma:+ma,st:+st,ag:+ag,av:9,posture,used:used==="1",distracted:distracted==="1",skills:skills==="-"?[]:skills.split(",")});
 }else if(f[0]==="E"){
  scene.turn.match.players.sort((a,b)=>+a.id-+b.id);
  scenarios.set(scene.name,scene);
 }else throw Error("invalid fixture: "+line);
}
let diffs=0,total=0;
const seen=new Set();
for(const [name,scene] of scenarios)for(const mode of ["reduced","all"]){
 const key=name+"|"+mode+"|";
 const expected=native.filter(l=>l.startsWith(key));
 const actual=generateLuglCandidates(scene.turn,{...scene.options,mode}).map(({action:a,pMove})=>[name,mode,a.kind,a.playerId??"",a.targetId??"",a.path?.map(e=>e.destination.y*26+e.destination.x).join(":")??"",bits(pMove)].join("|"));
 const unique=new Set(actual.map(l=>l.slice(0,l.lastIndexOf("|"))));
 if(unique.size!==actual.length)throw Error(key+" duplicate macro actions");
 if(!expected.length)throw Error(key+" missing oracle output");
 let errors=0;
 for(let i=0;i<Math.max(expected.length,actual.length);i++)if(expected[i]!==actual[i]){
  errors++;
  if(errors<=5)console.error(key,"index",i,"native",expected[i],"V4",actual[i]);
 }
 for(const l of expected)seen.add(l);
 console.log(name,mode,"native",expected.length,"V4",actual.length,"differences",errors);
 diffs+=errors;total+=expected.length;
}
if(native.some(l=>!seen.has(l)))throw Error("unexpected oracle rows");
console.log("TOTAL",total,"differences",diffs);
if(diffs)process.exitCode=1;
