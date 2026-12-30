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
 const [,variant,side,layout,dest,actor,path]=line.split('|');
 assert.ok(dest==='-'||/^\d+$/.test(dest),'unexpected reference destination '+dest);
 const key=variant+':'+side+':'+layout;
 assert.ok(!native.has(key));native.set(key,{dest,actor,path});
}
assert.equal(native.size,24,'incomplete reference matrix');
const options={minimumPathProbability:.95,supporterEligible:hasNativeTackleZone,opponentEligible:hasNativeTackleZone,blockOptions:()=>({})};
const stage=createCarrierProtectionStage(options);
const totals=[{agreement:0,exact:0,actorKnown:0,actorExact:0,pathExact:0},{agreement:0,exact:0,actorKnown:0,actorExact:0,pathExact:0}];
for(const variant of [0,1])for(const side of [0,1])for(let layout=0;layout<6;layout++){
 const count=totals[variant];
 const x=(side===0?10:15)+variant,sign=side===0?1:-1,y=variant===0?7:5;
 const player=(id,team,x,y,used=false)=>({id,side:team,position:{x,y},posture:'standing',ma:6,st:3,ag:3,av:8,skills:[],used});
 const players=[player('a',side,x,y),player('s',side,x-2*sign,y,layout===5)];
 if(layout===2||layout===3)players.push(player('g',side,x-sign,y-1));
 if(layout!==0)players.push(player('e',1-side,x+(layout===4?1:4)*sign,y));
 if(layout===3)players.push(player('f',1-side,x+3*sign,y+2));
 const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
 // Explicitly share the fixture's availability after beginTurn.
 const fixture={...t,match:{...t.match,players}};
 const decision=stage(fixture,{context:tacticalContext(fixture),exclusions:new DrefsanteDecisionExclusions()});
 const q=decision.action?.kind==='move'?decision.action.path.at(-1)?.destination:undefined;
 const dest=q?String(q.y*26+q.x):'-';
 const observed=native.get(variant+':'+side+':'+layout);
 const ref=observed.dest;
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
 console.log(JSON.stringify({variant,side,layout,reference:ref,v4:dest,referenceActor:observed.actor,v4Actor:actor,sameDecision,sameDestination,sameActor,samePath,referencePath:observed.path,v4Path:actualPath}));
 if(!sameDestination&&q&&ref!=='-'&&decision.action?.kind==='move'){
  const refKey=Number(ref),refQ={x:refKey%26,y:Math.floor(refKey/26)};
  const carrier=players[0],cache=new ReachCache();
  const metrics=(id,position)=>assessCarrierProtection({...fixture,match:{...fixture.match,players:players.map(p=>p.id===id?{...p,position,used:true}:p)}},carrier,options,cache);
  const hypotheticalReference=players.filter(p=>p.side===side&&p.id!==carrier.id&&!p.used).map(p=>({actor:p.id,probability:cache.drefsante(fixture.match,p.id,{spent:0,blizzard:false}).bestPaths.get(refKey)?.probability??0,metrics:metrics(p.id,refQ)}));
  console.log('D05 diagnostic '+JSON.stringify({variant,side,layout,before:assessCarrierProtection(fixture,carrier,options,cache),v4:{actor:decision.action.playerId,metrics:metrics(decision.action.playerId,q)},hypotheticalReference}));
 }
}
for(const [variant,count] of totals.entries())console.log('D05 comparative variant '+variant+': decision presence '+count.agreement+'/12; exact destination/no-move '+count.exact+'/12; actor '+count.actorExact+'/'+count.actorKnown+' observable; exact path '+count.pathExact+'/12');
for(const count of totals){
 assert.equal(count.agreement,12,'D05 decision presence divergence');
 assert.equal(count.exact,12,'D05 destination divergence');
 assert.equal(count.actorKnown,12,'D05 unobserved actor');
 assert.equal(count.actorExact,12,'D05 observable actor divergence');
 assert.equal(count.pathExact,12,'D05 exact path divergence');
}
