import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {pathToFileURL} from "node:url";
const {ordinaryReroll}=await import(pathToFileURL(process.argv[2]+"/reactions.js"));
const counts={ordinary:0},errors={};const failures=[];
function check(kind,actual,expected,where){if(actual===expected)return;errors[kind]=(errors[kind]??0)+1;if(failures.length<30)failures.push({kind,where,actual,expected});}
for(const line of readFileSync(process.argv[3],"utf8").split(/\r?\n/)){
 if(line.startsWith("ORD|")){
  const [,side,turn,stock,mode,thrower,ball,result]=line.split("|"),b=Number(ball);
  const c={onBall:b===1||b===5,nextBall:[2,3,6,7].includes(b),context:["ordinary","throwTeamMate","landing","bloodLust"][Number(mode)],throwTeamMate:thrower==="true",stock:Number(stock),turn:Number(turn)};
  check("ordinary",ordinaryReroll(c),result==="true",line);counts.ordinary++;
 }
}
console.log("D17 matrix",JSON.stringify(counts),"divergences",JSON.stringify(errors));
for(const f of failures)console.error(JSON.stringify(f));
assert.equal(counts.ordinary,2560);
assert.deepEqual(errors,{});
