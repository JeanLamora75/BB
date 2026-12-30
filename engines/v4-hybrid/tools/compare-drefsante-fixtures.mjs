import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join,dirname,resolve,delimiter} from "node:path";
import {fileURLToPath} from "node:url";
const here=dirname(fileURLToPath(import.meta.url)),jar=resolve(process.argv[2]);
const captured=process.argv[3];
const sha=createHash("sha256").update(readFileSync(jar)).digest("hex");
if(sha!=="657bdaff452e605e5a30a9795d247dd90fa6b1a8baf11976a003caa9587f1157")throw new Error("Unexpected Drefsante JAR SHA256: "+sha);
const temp=mkdtempSync(join(tmpdir(),"dref-oracle-"));
try {
 if(!captured)execFileSync("javac",["-cp",jar,"-d",temp,...["ReachMultiOracle","ReachOpponentSkillOracle","ReachSkillOracle"].map(n=>join(here,n+".java"))],{stdio:"inherit"});
 const multi=readFileSync(join(here,"../src/drefsante-multi-oracle.test.ts"),"utf8");
 const opponent=readFileSync(join(here,"../src/drefsante-opponent-skill-oracle.test.ts"),"utf8");
 const skill=readFileSync(join(here,"../src/drefsante-skill-oracle.test.ts"),"utf8");
 const active=JSON.parse(skill.match(/const fixtures=(.*?) as const;/s)[1]);
 const fixtures={...active,multi:JSON.parse(multi.match(/const groups=(.*?) as const;/s)[1]),...JSON.parse(opponent.match(/const fixtures=(.*?) as const;/s)[1])};
 let errors=0;
 for(const [name,groups] of Object.entries(fixtures)){
 const output=captured?readFileSync(join(captured,name+".csv"),"utf8"):execFileSync("java",["-Djava.awt.headless=true","-cp",jar+delimiter+temp,name==="multi"?"ReachMultiOracle":Object.hasOwn(active,name)?"ReachSkillOracle":"ReachOpponentSkillOracle",...(name==="multi"?[]:name==="BreakTackleST4"?["BreakTackle","4"]:[name])],{encoding:"utf8"});
 const rows=output.split(/\r?\n/).filter(s=>/^\d+,\d+,/.test(s)).map(s=>s.split(",").map(Number));
 const expected=new Map(groups.flatMap(([c,p,ids])=>ids.map(id=>[id,[c,p]])));
 const actual=new Map(rows.map(([id,c,p])=>[id,[c,p]]));
 let differences=rows.filter(([id,c,p])=>!Number.isInteger(id)||!Number.isInteger(c)||c<1||p<0||p>1||!Number.isFinite(p)).length+rows.length-actual.size+groups.reduce((n,g)=>n+g[2].length,0)-expected.size;
 if(!rows.length||!expected.size)differences++;
 for(const id of new Set([...expected.keys(),...actual.keys()])){
 const a=actual.get(id),e=expected.get(id);
 if(!a||!e||a[0]!==e[0]||!Number.isFinite(a[1])||Math.abs(a[1]-e[1])>1e-12){differences++;console.error(name,id,e,a);}
 }
 console.log(name,"native",rows.length,"fixture",expected.size,"differences",differences);
 errors+=differences;
 }
 if(errors)process.exitCode=1;
} finally {rmSync(temp,{recursive:true,force:true});}
