import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const [build,file]=process.argv.slice(2);
const load=name=>import(pathToFileURL(build+"/"+name+".js"));
const {beginTurn}=await load("activation");
const {tacticalContext}=await load("drefsante-tactical-context");
const {DrefsanteDecisionExclusions}=await load("drefsante-action-availability");
const {createNativePressureStage,defensiveTackleZones}=await load("drefsante-defense-pressure");
const {createNativeCarrierCombatStage}=await load("drefsante-defense-combat");
const {createNativeLooseRiseStage}=await load("drefsante-loose-receiver");
const {createNativeLooseStabStage}=await load("drefsante-loose-special");
const {ReachCache}=await load("reach-cache");
const {nativeCarrierScoringProjection}=await load("drefsante-carrier-stage");
function fixture(side,layout,turn,excluded){
 const cx=[13,3,7,10,5,2,18,8,2,11,6,0],ax=[9,5,6,9,10,2,14,4,5,8,3,3];
 const players=[];
 const add=(id,team,x,y,st,skills,posture="standing",used=false)=>players.push({id,side:team,position:{x:side===0?x:25-x,y},ma:6,st,ag:3,av:8,skills,posture,used});
 add("carrier",1-side,cx[layout],7,layout===4?4:3,layout===7?["Block","Dodge"]:[]);
 add("a",side,ax[layout],layout===5?8:7,layout===4?2:3,layout===7?["Block","Tackle"]:["Block"],layout===5?"prone":"standing",layout===6);
 add("b",side,Math.min(24,cx[layout]+3),11,3,layout===6?["Guard"]:[]);
 if(layout!==0){
  add("receiver",1-side,Math.max(0,cx[layout]-3),3,3,layout===9?["Catch"]:[],layout===10?"stunned":"standing");
  if([4,7,10].includes(layout))add("screen",1-side,cx[layout]+1,8,3,["Guard"]);
  if([3,8].includes(layout))add("c",side,Math.max(0,cx[layout]-1),9,3,[]);
 }
 const match={width:26,height:15,half:1,activeSide:side,turns:[turn,turn],score:[0,0],rerolls:[0,0],players,ball:{kind:"carried",playerId:"carrier"}};
 // beginTurn resets availability/counters; restore the native decision snapshot.
 const t={...beginTurn({...match,turns:[turn-1,turn-1]}),match};
 const exclusions=new DrefsanteDecisionExclusions();if(excluded)exclusions.addException(players.find(p=>p.id==="a"),"fixture");
 return {t,state:{context:tacticalContext(t),exclusions},carrier:players[0]};
}
const ids=set=>[...set].map(x=>x===null?"~":x).sort().join(",");
const cache=new ReachCache();
const stats={};const diffs=[];
for(const line of readFileSync(file,"utf8").split(/\r?\n/)){
 if(!line.startsWith("D08_STAGE|"))continue;
 const [,branch,side,layout,turn,excluded,threshold,wanted,kind,actor,path,details,ex,exBlock,exReceive,prob,nativeThreat,nativeLast,nativeZones]=line.split("|");
 const {t,state,carrier}=fixture(+side,+layout,+turn,excluded==="true");
 const rise=createNativeLooseRiseStage(createNativeLooseStabStage(false));
 const last=t.match.turns[0]===8&&t.match.turns[1]===8;
 const threat=nativeCarrierScoringProjection(t.match,{...carrier,used:false},carrier.position,false,0,2).turnsToScore===0;
 const actual=branch==="pressure"?createNativePressureStage({lastTeamToPlay:()=>last,canReachTouchdown:()=>threat,riseBeforeRisk:rise},cache)(t,state,+threshold,+wanted):createNativeCarrierCombatStage({},cache)(t,state,carrier,.88,+threshold);
 const a=actual.action,actualKind=a?a.kind==="move"?"MOVE_AND_FINISH":a.kind.toUpperCase():"-",actualActor=a?.playerId??"-";
 const square=id=>{const p=t.match.players.find(p=>p.id===id).position;return p.y*26+p.x;};
 const actualPath=a&&"path" in a?[square(a.playerId),...a.path.map(e=>e.destination.y*26+e.destination.x),...(a.kind==="blitz"?[square(a.targetId)]:[])].join(","):"-";
 const actualEx=ids(actual.exclusions.getExceptions()),actualBlock=ids(actual.exclusions.getExceptionsExceptBlock()),actualReceive=ids(actual.exclusions.getExceptionsExceptReceive());
 const key=branch+":"+threshold+":"+wanted,c=stats[key]??={cases:0,decisions:0,destinations:0,routes:0,reservations:0,targets:0,context:0,probabilityCases:0,probabilityMatch:0};c.cases++;
 const decision=kind===actualKind&&actor===actualActor;
 const dest=decision&&actualPath.split(",").at(-1)===path.split(",").at(-1);
 const route=decision&&actualPath===path;
 const reservation=actualEx===ex&&actualBlock===exBlock&&actualReceive===exReceive;
 const nativeTarget=kind==="BLITZ"?t.match.players.find(p=>p.position&&p.position.y*26+p.position.x===Number(path.split(",").at(-1)))?.id??"null":details.match(/getDefender=([^,]+)/)?.[1]??"null";
 const target=(a?.targetId??"null")===nativeTarget;
 const context=String(last)===nativeLast&&String(threat)===nativeThreat&&defensiveTackleZones(t,carrier)===+nativeZones;
 let pMatch=true;
 if(Number.isFinite(+prob)){
  c.probabilityCases++;
  const p=t.match.players.find(p=>p.id===actualActor);
  let probability=NaN;
  if(p&&a?.kind==="move"&&a.path.length){
   const snapshot=p.posture==="prone"?{...t.match,players:t.match.players.map(q=>q.id===p.id?{...q,posture:"standing"}:q)}:t.match;
   const node=cache.drefsante(snapshot,p.id,{spent:p.posture==="prone"?3:0}).bestPaths.get(Number(actualPath.split(",").at(-1)));
   probability=node?.probability??NaN;
  }
  pMatch=dest&&Math.abs(probability-Number(prob))<1e-12;if(pMatch)c.probabilityMatch++;
 }
 if(decision)c.decisions++;if(dest)c.destinations++;if(route)c.routes++;if(reservation)c.reservations++;if(target)c.targets++;if(context)c.context++;
 if(!decision||!route||!reservation||!target||!context||!pMatch)diffs.push({key,side,layout,turn,excluded,native:[kind,actor,path,ex,exBlock,exReceive,nativeTarget,nativeThreat,nativeLast,nativeZones,prob],actual:[actualKind,actualActor,actualPath,actualEx,actualBlock,actualReceive,a?.targetId??"null",threat,last,defensiveTackleZones(t,carrier),pMatch]});
}
assert.equal(Object.keys(stats).length,5);
for(const [k,v] of Object.entries(stats)){assert.equal(v.cases,96);console.log("D08_STAGE_COMPARISON",k,JSON.stringify(v));}
console.log("D08_DIFFERENCES",diffs.length);for(const d of diffs)console.log("D08_DIFF",JSON.stringify(d));
assert.equal(diffs.length,0,"Strict defense branch comparison failed; inspect D08_DIFF rows.");
