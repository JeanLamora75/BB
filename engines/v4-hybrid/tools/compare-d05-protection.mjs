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
 const [,side,layout,dest]=line.split('|');
 assert.ok(dest==='-'||/^\d+$/.test(dest),'unexpected reference destination '+dest);
 const key=side+':'+layout;
 assert.ok(!native.has(key));native.set(key,dest);
}
assert.equal(native.size,12,'incomplete reference matrix');
const options={minimumPathProbability:.95,supporterEligible:hasNativeTackleZone,opponentEligible:hasNativeTackleZone,blockOptions:()=>({})};
const stage=createCarrierProtectionStage(options);
let agreement=0,exact=0;
for(const side of [0,1])for(let layout=0;layout<6;layout++){
 const x=side===0?10:15,sign=side===0?1:-1;
 const player=(id,team,x,y,used=false)=>({id,side:team,position:{x,y},posture:'standing',ma:6,st:3,ag:3,av:8,skills:[],used});
 const players=[player('a',side,x,7),player('s',side,x-2*sign,7,layout===5)];
 if(layout===2||layout===3)players.push(player('g',side,x-sign,6));
 if(layout!==0)players.push(player('e',1-side,x+(layout===4?1:4)*sign,7));
 if(layout===3)players.push(player('f',1-side,x+3*sign,9));
 const t=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
 // Explicitly share the fixture's availability after beginTurn.
 const fixture={...t,match:{...t.match,players}};
 const decision=stage(fixture,{context:tacticalContext(fixture),exclusions:new DrefsanteDecisionExclusions()});
 const q=decision.action?.kind==='move'?decision.action.path.at(-1)?.destination:undefined;
 const dest=q?String(q.y*26+q.x):'-';
 const ref=native.get(side+':'+layout);
 const sameDecision=(dest==='-')===(ref==='-'),sameDestination=dest===ref;
 if(sameDecision)agreement++;if(sameDestination)exact++;
 console.log(JSON.stringify({side,layout,reference:ref,v4:dest,sameDecision,sameDestination}));
 if(!sameDestination&&q&&ref!=='-'&&decision.action?.kind==='move'){
  const refKey=Number(ref),refQ={x:refKey%26,y:Math.floor(refKey/26)};
  const carrier=players[0],cache=new ReachCache();
  const metrics=(id,position)=>assessCarrierProtection({...fixture,match:{...fixture.match,players:players.map(p=>p.id===id?{...p,position,used:true}:p)}},carrier,options,cache);
  const hypotheticalReference=players.filter(p=>p.side===side&&p.id!==carrier.id&&!p.used).map(p=>({actor:p.id,probability:cache.drefsante(fixture.match,p.id,{spent:0,blizzard:false}).bestPaths.get(refKey)?.probability??0,metrics:metrics(p.id,refQ)}));
  console.log('D05 diagnostic '+JSON.stringify({side,layout,before:assessCarrierProtection(fixture,carrier,options,cache),v4:{actor:decision.action.playerId,metrics:metrics(decision.action.playerId,q)},hypotheticalReference}));
 }
}
console.log('D05 comparative decision presence: '+agreement+'/12; exact destination/no-move: '+exact+'/12');
assert.equal(agreement,12,'D05 decision presence divergence');
assert.equal(exact,12,'D05 destination divergence');
