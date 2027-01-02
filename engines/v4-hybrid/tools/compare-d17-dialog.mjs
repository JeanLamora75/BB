import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {pathToFileURL} from "node:url";
const {ordinaryReroll,blockPriorities,chooseBlockFace,blockReroll}=await import(pathToFileURL(process.argv[2]+"/reactions.js"));
const {selectBlockFace}=await import(pathToFileURL(process.argv[2]+"/block.js"));
const faceNames={ATTACKER_DOWN:"attackerDown",BOTH_DOWN:"bothDown",PUSHED:"push",DEFENDER_STUMBLES:"stumbles",DEFENDER_DOWN:"defenderDown"};
const facesOf=s=>s.split(",").map(f=>{assert.ok(faceNames[f],f);return faceNames[f]});
const skills=(mask,names)=>names.filter((_,i)=>Number(mask)&(1<<i));
let cBlock;
const counts={ordinary:0,block:0,dice:0,chain:0},errors={};const failures=[];
function check(kind,actual,expected,where){if(actual===expected)return;errors[kind]=(errors[kind]??0)+1;if(failures.length<30)failures.push({kind,where,actual,expected});}
for(const line of readFileSync(process.argv[3],"utf8").split(/\r?\n/)){
 if(line.startsWith("ORD|")){
  const [,side,turn,stock,mode,thrower,ball,result]=line.split("|"),b=Number(ball);
  const c={onBall:b===1||b===5,nextBall:[2,3,6,7].includes(b),context:["ordinary","throwTeamMate","landing","bloodLust"][Number(mode)],throwTeamMate:thrower==="true",stock:Number(stock),turn:Number(turn)};
  check("ordinary",ordinaryReroll(c),result==="true",line);counts.ordinary++;
 }else if(line.startsWith("BLOCK|")){
  const [,am,dm,same,carrier,layout,surf,prior]=line.split("|");
  cBlock={sameTeam:same==="true",defenderCarrier:carrier==="true",surf:surf==="true",attackerSkills:skills(am,["Block","Wrestle","Tackle"]),defenderSkills:skills(dm,["Block","Wrestle","Dodge"])};
  check("priorities",blockPriorities(cBlock).join(","),facesOf(prior).join(","),line);counts.block++;
 }else if(line.startsWith("DICE|")){
  assert.ok(cBlock);
  const [,chooser,raw,index,reroll]=line.split("|"),faces=facesOf(raw),aChooses=chooser==="true",idx=Number(index);
  const selected=chooseBlockFace(faces,cBlock,aChooses);
  check("choice",selected,idx,line);
  check("blockReroll",blockReroll({...cBlock,face:faces[selected]}),reroll==="true",line);
  const numeric=faces.map((f,i)=>f==="push"?3+i%2:["attackerDown","bothDown",null,null,"stumbles","defenderDown"].indexOf(f)+1);
  const att={side:0,skills:cBlock.attackerSkills},def={side:cBlock.sameTeam?0:1,skills:cBlock.defenderSkills};
  check("selectBlockFace",selectBlockFace(numeric,att,def,aChooses,{kind:"drefsante",surf:cBlock.surf}),numeric[idx],line);
  counts.dice++;
 }else if(line.startsWith("CHAIN|")){
  counts.chain++;
  // Integration observations are retained in the log pending comparison.
  console.log(line);
 }
}
console.log("D17 matrix",JSON.stringify(counts),"divergences",JSON.stringify(errors));
for(const f of failures)console.error(JSON.stringify(f));
assert.equal(counts.ordinary,2560);
assert.equal(counts.block,1024);
assert.equal(counts.dice,71680);
assert.equal(counts.chain,1024);
assert.deepEqual(errors,{});
