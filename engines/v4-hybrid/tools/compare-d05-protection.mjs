import fs from 'node:fs';
import assert from 'node:assert/strict';
import {beginTurn} from '/tmp/r5-protection/activation.js';
import {createCarrierProtectionStage,assessCarrierProtection} from '/tmp/r5-protection/carrier-protection.js';
import {DrefsanteDecisionExclusions} from '/tmp/r5-protection/drefsante-action-availability.js';
import {hasNativeTackleZone} from '/tmp/r5-protection/drefsante-block-metrics.js';
import {tacticalContext} from '/tmp/r5-protection/drefsante-tactical-context.js';
import {ReachCache} from '/tmp/r5-protection/reach-cache.js';
const native=new Map();
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(!line.startsWith('PROTECTION|'))continue;
 const [,variant,side,layout,dest,actor,path,roles,direct]=line.split('|');
 assert.ok(dest==='-'||/^\d+$/.test(dest),'unexpected reference destination '+dest);
 const key=variant+':'+side+':'+layout;
 assert.ok(!native.has(key));native.set(key,{dest,actor,path,roles,direct:Number(direct)});
}
assert.equal(native.size,56,'incomplete reference matrix');
const options={minimumPathProbability:.95,supporterEligible:hasNativeTackleZone,opponentEligible:hasNativeTackleZone,blockOptions:()=>({})};
const stage=createCarrierProtectionStage(options);
const totals=Array.from({length:6},()=>({agreement:0,exact:0,actorKnown:0,actorExact:0,pathExact:0,roles:0,direct:0}));
const labels=['baseline','translated','reservations','threats','support arbitration','skills (explicit activation policy for BoneHead)'];
for(const variant of [0,1,2,3,4,5])for(const side of [0,1])for(let layout=0;layout<(variant<2?6:4);layout++){
 const count=totals[variant];
 const x=(side===0?10:15)+(variant===1?1:0),sign=side===0?1:-1,y=variant===1?5:7;
 const player=(id,team,x,y,extra={})=>({id,side:team,position:{x,y},posture:'standing',ma:6,st:3,ag:3,av:8,skills:[],used:false,...extra});
 const players=[player('a',side,x,y),player('s',side,x-2*sign,y,{used:variant<2&&layout===5||variant===4&&layout===1,skills:variant===5?([['Dodge'],['Sure Feet'],[],['BoneHead']][layout]):[]})];
 if(variant<2){
  if(layout===2||layout===3)players.push(player('g',side,x-sign,y-1));
  if(layout!==0)players.push(player('e',1-side,x+(layout===4?1:4)*sign,y));
  if(layout===3)players.push(player('f',1-side,x+3*sign,y+2));
 }else if(variant===2){
  players.push(player('e',1-side,x+4*sign,y));
  if(layout===3)players.push(player('g',side,x-sign,y-1));
 }else if(variant===3){
  players.push(player('e',1-side,x+(layout===3?4:1)*sign,y,{st:layout===1?4:3,posture:layout===3?'stunned':'standing'}));
  if(layout===2)players.push(player('f',1-side,x,y+1,{st:4}));
 }else if(variant===4){
  players.push(player('h',side,x-3*sign,y+1,{used:layout===2}));
  if(layout!==3)players.push(player('e',1-side,x+4*sign,y));
 }else{
  players.push(player('e',1-side,x+4*sign,y,{skills:layout===2?['Block']:[]}));
 }
 const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
 // Explicitly share the fixture's availability after beginTurn.
 const fixture={...t,match:{...t.match,players}};
 const exclusions=new DrefsanteDecisionExclusions();
 const reserved=variant===2?players.find(p=>p.id===(layout===3?'g':'s')):undefined;
 if(reserved){
  if(layout===1)exclusions.addExceptionButNotForBlock(reserved,'fixture');
  else if(layout===2)exclusions.addExceptionButNotForReceive(reserved,'fixture');
  else exclusions.addException(reserved,'fixture');
 }
 const isActivationCase=variant===5&&layout===3;
 if(isActivationCase){
  const strict=stage(fixture,{context:tacticalContext(fixture),exclusions:new DrefsanteDecisionExclusions()});
  assert.equal(strict.action,undefined,'strict default must retain activation gate');
 }
 // The reference decision can be observed independently of the actual
 // activation roll. Compare this skill with an explicit conditional path
 // policy and retain the physically correct activation probability.
 const policy=isActivationCase?createCarrierProtectionStage({...options,supporterActivationProbability:p=>p.skills.includes('BoneHead')?5/6:1,minimumSupporterActivationProbability:5/6}):stage;
 const decision=policy(fixture,{context:tacticalContext(fixture),exclusions});
 const q=decision.action?.kind==='move'?decision.action.path.at(-1)?.destination:undefined;
 const dest=q?String(q.y*26+q.x):'-';
 const observed=native.get(variant+':'+side+':'+layout);
 const ref=observed.dest;
 const roles=reserved?['move','block','receive'].map(role=>decision.exclusions.allows(reserved.id,role)?'1':'0').join(''):'-';
 const direct=variant===3?assessCarrierProtection(fixture,players[0],options).immediateBlockThreat:0;
 const sameRoles=roles===observed.roles,sameDirect=Math.abs(direct-observed.direct)<1e-6;
 if(sameRoles)count.roles++;if(sameDirect)count.direct++;
 const actor=decision.action?.kind==='move'?decision.action.playerId:'-';
 const actualPath=q?decision.action.path.map(e=>e.destination.y*26+e.destination.x).join(","):"-";
 // Reference paths include the actor origin; V4 edges encode destinations only.
 const origin=players.find(p=>p.id===observed.actor)?.position;
 const normalizedReference=observed.path==="-"?"-":(()=>{
  assert.ok(origin,"reference actor origin unavailable");
  const squares=observed.path.split(",");
  assert.equal(squares.shift(),String(origin.y*26+origin.x),"reference path origin mismatch");
  return squares.join(",");
 })();
 const samePath=actualPath===normalizedReference;
 if(samePath)count.pathExact++;
 const sameActor=observed.actor==='?'?null:actor===observed.actor;
 if(sameActor!==null)count.actorKnown++;if(sameActor===true)count.actorExact++;
 const sameDecision=(dest==='-')===(ref==='-'),sameDestination=dest===ref;
 if(sameDecision)count.agreement++;if(sameDestination)count.exact++;
 console.log(JSON.stringify({variant,side,layout,reference:ref,v4:dest,referenceActor:observed.actor,v4Actor:actor,sameDecision,sameDestination,sameActor,samePath,referencePath:observed.path,v4Path:actualPath,roles,referenceRoles:observed.roles,sameRoles,direct,referenceDirect:observed.direct,sameDirect}));
 if(!sameDestination&&q&&ref!=='-'&&decision.action?.kind==='move'){
  const refKey=Number(ref),refQ={x:refKey%26,y:Math.floor(refKey/26)};
  const carrier=players[0],cache=new ReachCache();
  const metrics=(id,position)=>assessCarrierProtection({...fixture,match:{...fixture.match,players:players.map(p=>p.id===id?{...p,position,used:true}:p)}},carrier,options,cache);
  const hypotheticalReference=players.filter(p=>p.side===side&&p.id!==carrier.id&&!p.used).map(p=>({actor:p.id,probability:cache.drefsante(fixture.match,p.id,{spent:0,blizzard:false}).bestPaths.get(refKey)?.probability??0,metrics:metrics(p.id,refQ)}));
  console.log('D05 diagnostic '+JSON.stringify({variant,side,layout,before:assessCarrierProtection(fixture,carrier,options,cache),v4:{actor:decision.action.playerId,metrics:metrics(decision.action.playerId,q)},hypotheticalReference}));
 }
}
for(const [variant,count] of totals.entries()){
 const n=variant<2?12:8;
 console.log('D05 family '+labels[variant]+': '+JSON.stringify({...count,total:n}));
}
for(const [variant,count] of totals.entries()){
 const n=variant<2?12:8,label=labels[variant];
 for(const metric of ['agreement','exact','actorKnown','actorExact','pathExact','roles','direct'])
  assert.equal(count[metric],n,label+' '+metric+' divergence');
}
