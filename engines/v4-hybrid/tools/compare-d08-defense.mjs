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
const {nativeLastDefendingTeam,nativeDefensiveCarrierCanScore}=await load("drefsante-defense-autonomous");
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
 const last=nativeLastDefendingTeam(t);
 const threat=nativeDefensiveCarrierCanScore(t,carrier);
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

const {createNativeMarkReceiverStage,createNativeImproveDefenseStage}=await load("drefsante-defense-residual");
const {createNativeAutonomousDefenseStage}=await load("drefsante-defense-autonomous");
function residualFixture(side,k,turn,excluded){
 const players=[];
 const add=(id,team,x,y,st,skills,posture="standing",used=false)=>players.push({id,side:team,position:{x:side===0?x:25-x,y},ma:6,st,ag:3,av:8,skills,posture,used});
 add("carrier",1-side,k>=12?[2,5,8,12][k%4]:k%3===0?16:k%3===1?11:7,k>=12?(k%2===0?1:13):7,3,[]);
 add("a",side,5+k%3,6,3,k%4===0?["Block"]:[],k%4===3?"prone":"standing",k===9);
 add("b",side,9,10,3,k%4===1?["Tackle"]:[]);
 add("receiver",1-side,2+k%5,3,3,k%4===0?["Catch"]:[],k===8?"stunned":"standing");
 if(k%2===1)add("r2",1-side,4,11,3,["Dodge"]);
 if(k%4===2)add("c",side,3+k%5,4,3,[]);
 const match={width:26,height:15,half:1,activeSide:side,turns:[turn,turn],score:[0,0],rerolls:[0,0],players,ball:{kind:"carried",playerId:"carrier"}};
 const t={...beginTurn({...match,turns:[turn-1,turn-1]}),match};
 const exclusions=new DrefsanteDecisionExclusions();if(excluded)exclusions.addException(players.find(p=>p.id==="a"),"fixture");
 return {t,state:{context:tacticalContext(t),exclusions}};
}
const residualStats={},residualDiffs=[];
const rise=createNativeLooseRiseStage(createNativeLooseStabStage(false));
for(const line of readFileSync(file,"utf8").split(/\r?\n/)){
 if(!line.startsWith("D08_RESIDUAL|"))continue;
 const [,branch,side,layout,turn,excluded,kind,actor,path,details,ex,exBlock,exReceive]=line.split("|");
 const {t,state}=residualFixture(+side,+layout,+turn,excluded==="true");
 const actual=branch==="receiver"?createNativeMarkReceiverStage()(t,state,.95):createNativeImproveDefenseStage(rise)(t,state,.88);
 const a=actual.action,actualKind=a?a.kind==="move"?"MOVE_AND_FINISH":a.kind.toUpperCase():"-",actualActor=a?.playerId??"-";
 const square=id=>{const p=t.match.players.find(p=>p.id===id).position;return p.y*26+p.x;};
 const actualPath=a&&"path" in a?[square(a.playerId),...a.path.map(e=>e.destination.y*26+e.destination.x)].join(","):"-";
 const actualEx=ids(actual.exclusions.getExceptions()),actualBlock=ids(actual.exclusions.getExceptionsExceptBlock()),actualReceive=ids(actual.exclusions.getExceptionsExceptReceive());
 const c=residualStats[branch]??={cases:0,decisions:0,destinations:0,routes:0,reservations:0};c.cases++;
 const decision=kind===actualKind&&actor===actualActor,dest=decision&&actualPath.split(",").at(-1)===path.split(",").at(-1),route=decision&&actualPath===path,reservation=actualEx===ex&&actualBlock===exBlock&&actualReceive===exReceive;
 if(decision)c.decisions++;if(dest)c.destinations++;if(route)c.routes++;if(reservation)c.reservations++;
 if(!decision||!route||!reservation)residualDiffs.push({branch,side,layout,turn,excluded,native:[kind,actor,path,ex,exBlock,exReceive],actual:[actualKind,actualActor,actualPath,actualEx,actualBlock,actualReceive]});
}
for(const [k,v] of Object.entries(residualStats)){assert.equal(v.cases,k==="position"?128:96);console.log("D08_RESIDUAL_COMPARISON",k,JSON.stringify(v));}
assert.equal(Object.keys(residualStats).length,2);
console.log("D08_RESIDUAL_DIFFS",residualDiffs.length);
for(const d of residualDiffs)console.log("D08_RESIDUAL_DIFF",JSON.stringify(d));

const repeats=new Map();
for(const line of readFileSync(file,"utf8").split(/\r?\n/)){
 if(!line.startsWith("D08_REPEAT|"))continue;
 const [,branch,side,layout,turn,excluded,kind,actor,path]=line.split("|");
 const key=[branch,side,layout,turn,excluded].join("|"),list=repeats.get(key)??[];list.push([kind,actor,path].join("|"));repeats.set(key,list);
}
assert.equal(repeats.size,50);
for(const [key,paths] of repeats){assert.equal(paths.length,24);console.log("D08_REPEAT_VARIANTS",key,JSON.stringify([...new Set(paths)]));}
let accepted=0;
for(const d of residualDiffs){
 const key=[d.branch,d.side,d.layout,d.turn,d.excluded].join("|");
 const paths=repeats.get(key)??[];
 if(d.native.slice(3).join("|")===d.actual.slice(3).join("|")&&paths.includes(d.actual.slice(0,3).join("|"))){accepted++;console.log("D08_NATIVE_ALTERNATIVE",key);}
}
console.log("D08_NATIVE_ALTERNATIVES_ACCEPTED",accepted,"UNRESOLVED",residualDiffs.length-accepted);
assert.equal(residualDiffs.length-accepted,0,"Unresolved defensive departures");

const {createNativeDefenseStages}=await load("drefsante-defense-autonomous");
const {createNativeUrgentDefenseStage}=await load("drefsante-defense");

const entryStats={},entryDiffs=[];
for(const line of readFileSync(file,"utf8").split(/\r?\n/)){
 if(!line.startsWith("D08_NATIVE|"))continue;
 const [,branch,side,layout,turn,excluded,threshold,kind,actor,path,details,ex,exBlock,exReceive]=line.split("|");
 const {t,state}=fixture(+side,+layout,+turn,excluded==="true");
 const options={};
 const actual=(branch==="moveActionWhenOtherHasBall"?createNativeAutonomousDefenseStage(options):createNativeUrgentDefenseStage(createNativeDefenseStages(options)))(t,state);
 const a=actual.action,actualKind=a?a.kind==="move"?"MOVE_AND_FINISH":a.kind.toUpperCase():"-",actualActor=a?.playerId??"-";
 const square=id=>{const p=t.match.players.find(p=>p.id===id).position;return p.y*26+p.x;};
 const actualPath=a&&"path" in a?[square(a.playerId),...a.path.map(e=>e.destination.y*26+e.destination.x),...(a.kind==="blitz"?[square(a.targetId)]:[])].join(","):"-";
 const actualEx=ids(actual.exclusions.getExceptions()),actualBlock=ids(actual.exclusions.getExceptionsExceptBlock()),actualReceive=ids(actual.exclusions.getExceptionsExceptReceive());
 const c=entryStats[branch]??={cases:0,decisions:0,destinations:0,routes:0,reservations:0};c.cases++;
 const decision=kind===actualKind&&actor===actualActor,dest=decision&&actualPath.split(",").at(-1)===path.split(",").at(-1),route=decision&&actualPath===path,reservation=actualEx===ex&&actualBlock===exBlock&&actualReceive===exReceive;
 if(decision)c.decisions++;if(dest)c.destinations++;if(route)c.routes++;if(reservation)c.reservations++;
 if(!decision||!route||!reservation)entryDiffs.push({branch,side,layout,turn,excluded,native:[kind,actor,path,ex,exBlock,exReceive],actual:[actualKind,actualActor,actualPath,actualEx,actualBlock,actualReceive]});
}
for(const [k,v] of Object.entries(entryStats)){assert.equal(v.cases,96);console.log("D08_ENTRY_COMPARISON",k,JSON.stringify(v));}
console.log("D08_ENTRY_DIFFS",entryDiffs.length);
for(const d of entryDiffs)console.log("D08_ENTRY_DIFF",JSON.stringify(d));
assert.equal(entryDiffs.length,0,"Native ordinary integrated entry mismatch");

const {nativeTeammateThrowProbability,nativeTeammateThrowContext,nativeTeammateThrowActivation}=await load("drefsante-defense-throw-probability");
let throwProbabilityCases=0;
let boardThrowCases=0;
const throwBands=new Set(),throwModifiers=new Set();
for(const line of readFileSync(file,"utf8").split(/\r?\n/)){
 if(!line.startsWith("D08_THROW_PROBABILITY|"))continue;
 const [,side,k,expanded,sunny,origin,target,band,activation,modifier,hungry,expected]=line.split("|");
 const sideN=Number(side),kN=Number(k),players=[];
 const add=(id,team,x,y,skills,posture="standing",used=false)=>players.push({id,side:team,position:{x:sideN===0?x:25-x,y},ma:6,st:3,ag:3,av:8,skills,posture,used});
 if(expanded==="true"){
  const skills=[[],["StrongArm"],["AlwaysHungry"],["Accurate"],["ExtraArms"],["Stunty"],["NervesOfSteel"],["StrongArm","Accurate","AlwaysHungry"]];
  const traits=[["BoneHead"],["ReallyStupid"],["WildAnimal"],["TakeRoot"],["BoneHead","ReallyStupid"],["WildAnimal","TakeRoot"],["ReallyStupid","AlwaysHungry"],["BoneHead","WildAnimal","TakeRoot"]];
  add("carrier",1-sideN,4,7,[]);add("thrower",sideN,8,7,["ThrowTeamMate",...(kN>=16?traits[kN%8]:skills[kN%8])]);
  add("ammo",sideN,kN>=24?10:8,8,["RightStuff"]);
  if(kN%2===1)add("screen",1-sideN,9,6,[]);
  if(kN>=8)add("presence",1-sideN,10,7,["DisturbingPresence"]);
 }else{
  add("carrier",1-sideN,kN%3===2?7:4,7,[]);
  add("thrower",sideN,8+kN%3,7,kN===10?[]:kN%4===1?["ThrowTeamMate","StrongArm"]:kN%4===2?["ThrowTeamMate","AlwaysHungry"]:["ThrowTeamMate"],"standing",kN===9);
  add("ammo",sideN,8+kN%3+(kN%2===0?0:3),8,kN===11?[]:["RightStuff"],kN===8?"prone":"standing");
  if(kN%4===3)add("screen",1-sideN,9,6,[]);
 }
 const match={width:26,height:15,half:1,activeSide:sideN,turns:[4,4],score:[0,0],rerolls:[0,0],players,ball:{kind:"carried",playerId:"carrier"}};
 const square=id=>({x:Number(id)%26,y:Math.floor(Number(id)/26)});
 const thrower=players.find(p=>p.id==="thrower");
 const ctx=nativeTeammateThrowContext(match,thrower,square(origin),square(target),{sunny:sunny==="true"});
 assert.deepEqual(ctx,{band,modifier:Number(modifier)},JSON.stringify({side,k,expanded,sunny,origin,target,ctx,band,modifier}));
 const boardActivation=nativeTeammateThrowActivation(match,thrower,thrower.used);
 assert.ok(Math.abs(boardActivation-Number(activation))<1e-12,JSON.stringify({side,k,expanded,sunny,boardActivation,activation}));
 const boardProb=nativeTeammateThrowProbability(ctx.band!=="NONE",boardActivation,ctx.modifier,thrower.skills.includes("AlwaysHungry"));
 assert.ok(Math.abs(boardProb-Number(expected))<1e-12);
 boardThrowCases++;
 const actual=nativeTeammateThrowProbability(band!=="NONE",Number(activation),Number(modifier),hungry==="true");
 assert.ok(Math.abs(actual-Number(expected))<1e-12,JSON.stringify({side,k,origin,target,band,activation,modifier,hungry,expected,actual}));
 throwProbabilityCases++;throwBands.add(band);throwModifiers.add(Number(modifier));
}
assert.equal(throwProbabilityCases,1064);
assert.equal(boardThrowCases,1064);
console.log("D08_THROW_PROBABILITY_COMPARISON",JSON.stringify({cases:throwProbabilityCases,matched:throwProbabilityCases,boardThrowCases,bands:[...throwBands],modifiers:[...throwModifiers]}));

const {selectNativeDefenseThrow,nativeThrowMovement}=await load("drefsante-defense-throw-selector");
const throwRows=readFileSync(file,"utf8").split(/\r?\n/);
const throwRepeats=new Map();
for(const line of throwRows){
 if(!line.startsWith("D08_THROW_REPEAT|"))continue;
 const [,side,k,safe,excluded,kind,actor,path]=line.split("|");
 const key=[side,k,safe].join("|"),list=throwRepeats.get(key)??new Set();
 list.add([kind,actor,path].join("|"));throwRepeats.set(key,list);
}
const {createNativeDefenseThrowStage}=await load("drefsante-defense-autonomous");
const throwStats={cases:0,decisions:0,strictPaths:0,observedPaths:0,nativeDestinationInCandidates:0,reservations:0,ammoMatches:0,integratedPreparations:0,integratedThrows:0,inapplicable:0};
for(const line of throwRows){
 if(!line.startsWith("D08_THROW|"))continue;
 const [,side,k,safe,excluded,kind,actor,path,details,ex]=line.split("|");
 const sideN=Number(side),kN=Number(k),players=[];
 const add=(id,team,x,y,st,skills,posture="standing",used=false)=>players.push({id,side:team,position:{x:sideN===0?x:25-x,y},ma:6,st,ag:3,av:8,skills,posture,used});
 if(kN>=12){
  add("carrier",1-sideN,4,7,3,[]);add("thrower",sideN,7,7,5,["ThrowTeamMate"]);
  add("ammo",sideN,7,8,2,["RightStuff"],"standing",kN===13||kN===14);
  add("ammo2",sideN,7,6,2,["RightStuff"],"standing",kN===12||kN===14);
 }else{
 add("carrier",1-sideN,kN%3===2?7:4,7,3,[]);
 add("thrower",sideN,8+kN%3,7,5,kN===10?[]:kN%4===1?["ThrowTeamMate","StrongArm"]:kN%4===2?["ThrowTeamMate","AlwaysHungry"]:["ThrowTeamMate"],"standing",kN===9);
 add("ammo",sideN,8+kN%3+(kN%2===0?0:3),8,2,kN===11?[]:["RightStuff"],kN===8?"prone":"standing");
 if(kN%4===3)add("screen",1-sideN,9,6,3,[]);
 }
 const match={width:26,height:15,half:1,activeSide:sideN,turns:[4,4],score:[0,0],rerolls:[0,0],players,ball:{kind:"carried",playerId:"carrier"}};
 const t={...beginTurn({...match,turns:[3,3]}),match};
 const sel=selectNativeDefenseThrow(t,players[0],safe==="true");
 const sq=q=>q.y*26+q.x;
 const enc=(candidate,kind)=>[sq((kind==="throw"?candidate.thrower:candidate.ammo).position),...nativeThrowMovement(candidate,kind).map(e=>sq(e.destination)),...(kind==="throw"?[sq(candidate.target)]:[])].join(",");
 const ak=sel?sel.kind==="throw"?"THROW_PLAYER":"MOVE_AND_FINISH":"-",aa=sel?sel.kind==="throw"?sel.selected.thrower.id:sel.selected.ammo.id:"-",ap=sel?enc(sel.selected,sel.kind):"-";
 const dec=ak===kind&&aa===actor,strict=dec&&ap===path,observed=strict||(throwRepeats.get([side,k,safe].join("|"))?.has([ak,aa,ap].join("|"))??false);
 const dest=kind==="THROW_PLAYER"?path.split(",").at(-2):path.split(",").at(-1);
 const candidateDest=dec&&(!sel||sel.alternatives.some(c=>String(sq(sel.kind==="throw"?c.origin:c.ammoPath.position))===dest));
 const exclusions=new DrefsanteDecisionExclusions();
 if(excluded==="true")exclusions.addException(players.find(p=>p.id==="thrower"),"fixture");
 const state={context:tacticalContext(t),exclusions};
 const integrated=createNativeDefenseThrowStage()(t,state,players[0],safe==="true");
 if(sel?.kind==="throw"){assert.equal(integrated.action.kind,"throwPlayer");assert.equal(integrated.action.playerId,aa);assert.equal(integrated.action.ammoId,sel.selected.ammo.id);assert.deepEqual(integrated.action.target,sel.selected.target);assert.deepEqual(integrated.action.path,nativeThrowMovement(sel.selected,"throw"));throwStats.integratedThrows++;}
 if(sel?.kind==="prepare"){assert.equal(integrated.action.kind,"move");assert.equal(integrated.action.playerId,aa);assert.deepEqual(integrated.action.path,nativeThrowMovement(sel.selected,"prepare"));throwStats.integratedPreparations++;}
 if(!sel){assert.equal(integrated,state);throwStats.inapplicable++;}
 const reservation=ids((integrated??state).exclusions.getExceptions())===ex;
 const ammoMatch=kind!=="THROW_PLAYER"||details.includes("getDefender="+sel?.selected.ammo.id+",");
 if(ammoMatch)throwStats.ammoMatches++;
 throwStats.cases++;if(dec)throwStats.decisions++;if(strict)throwStats.strictPaths++;if(observed)throwStats.observedPaths++;if(candidateDest)throwStats.nativeDestinationInCandidates++;if(reservation)throwStats.reservations++;
 if(!observed||!candidateDest||!reservation||!ammoMatch)console.log("D08_THROW_SELECTOR_DIFF",JSON.stringify({side,k,safe,excluded,native:[kind,actor,path,ex],actual:[ak,aa,ap],candidateDest,ammoMatch,alts:sel?.alternatives.map(c=>[enc(c,sel.kind),c.probability]).slice(0,20)}));
}
assert.equal(throwStats.cases,128);
console.log("D08_THROW_SELECTOR_COMPARISON",JSON.stringify(throwStats));
assert.equal(throwStats.decisions,throwStats.cases,"Native throw decision mismatch");
assert.equal(throwStats.ammoMatches,throwStats.cases,"Native throw payload mismatch");
assert.equal(throwStats.reservations,throwStats.cases,"Native throw reservation mismatch");
assert.equal(throwStats.nativeDestinationInCandidates,throwStats.cases,"Native throw destination outside retained candidates");
assert.equal(throwStats.observedPaths,throwStats.cases,"Native throw route not observed");
