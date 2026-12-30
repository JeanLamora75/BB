import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const {calculateReach,reconstructReachPath}=await import(pathToFileURL(resolve(process.argv[2])).href);
const dir=process.argv[3];
const bits=p=>{const a=new DataView(new ArrayBuffer(4));a.setFloat32(0,p);return a.getUint32(0).toString(16).padStart(8,"0");};
let failures=0;
for(const scenario of ["empty","marked","dodge","distracted","surefeet","prone","loose","dense","sprint","edge"]){
 const actor={id:"p",side:0,position:scenario==="edge"?{x:0,y:0}:{x:7,y:5},posture:scenario==="prone"?"prone":"standing",ma:scenario==="dense"?5:scenario==="prone"?4:2,st:3,ag:3,av:8,skills:scenario==="dense"?["Dodge","Sure Feet"]:scenario==="sprint"?["Sprint"]:scenario==="dodge"?["Dodge"]:scenario==="surefeet"?["Sure Feet"]:[],used:false};
 const players=[actor];
 if(["marked","dodge","distracted"].includes(scenario))players.push({...actor,id:"e",side:1,position:{x:7,y:6},skills:[],distracted:scenario==="distracted"});
 if(scenario==="dense")for(const [i,x,y] of [[11,7,6],[12,8,5],[13,9,7],[14,5,4]])players.push({...actor,id:"e"+i,side:1,position:{x,y},skills:[]});
 const match={width:26,height:15,half:1,activeSide:0,turns:[1,0],score:[0,0],rerolls:[2,2],players,ball:scenario==="loose"?{kind:"loose",position:{x:8,y:5}}:{kind:"offPitch"}};
 const native=new Map(readFileSync(resolve(dir,scenario+".csv"),"utf8").trim().split(/\r?\n/).map(line=>{const [id,...rest]=line.split(",");return [Number(id),rest.join(",")];}));
 const actual=calculateReach(match,actor).destinations;
 let differences=0;
 for(const id of new Set([...native.keys(),...actual.keys()])){
  const node=actual.get(id);
  const row=node?[node.steps,bits(node.probability),reconstructReachPath(node).map(p=>p.y*26+p.x).join(":")].join(","):undefined;
  if(row!==native.get(id)){differences++;if(differences<=10)console.error(scenario,id,"native",native.get(id),"V4",row);}
 }
 console.log(scenario,"native",native.size,"V4",actual.size,"differences",differences);
 failures+=differences;
}
if(failures)process.exitCode=1;
