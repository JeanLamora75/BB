import fs from 'node:fs';
import assert from 'node:assert/strict';
import {beginTurn} from '/tmp/r5-receiver/activation.js';
import {chooseReceiverHandoff} from '/tmp/r5-receiver/receiver-handoff.js';
// Only the ordinary, unmarked legal handoff subproblem is a conformance gate.
// The marked and ineligible variants remain explicit diagnostics; the native
// tactical estimator must not replace physical eligibility or catch rules.
const cases=new Set([1,5,7,10,12,15,18,21,24,25,26,30,35]);
const diagnostic=new Set([27,28,29,31,32]);
let matched=0,total=0;
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 if(!line.startsWith('D06_CATCH|'))continue;
 const [,sideText,layoutText,method,target,result]=line.split('|');
 if(method!=='getBestProbabilityToHandoff'||target!=='r')continue;
 const side=Number(sideText),layout=Number(layoutText);
 if(!cases.has(layout)&&!diagnostic.has(layout))continue;
 const sign=side===0?1:-1,end=side===0?25:0,y=7,k=layout-12;
 const player=(id,team,x,y,extra={})=>({id,side:team,position:{x,y},posture:'standing',ma:6,st:3,ag:3,av:8,skills:[],used:false,...extra});
 const a=player('a',side,end-(layout>=7?12:8)*sign,y,{skills:layout===10?[]:['Pass']});
 const d=layout<12?(layout===7?7:layout===10?1:3):k<10?k+3:7;
 const r=player('r',side,end-d*sign,d===12?y+1:y,{ma:k===10?4:k===11?8:6,ag:k===12?2:k===13?4:3,skills:layout===5||k===14?['Catch']:k===15?['No Hands']:k===20?['Dodge']:[],posture:k===16?'prone':k===17?'stunned':'standing',used:k===18});
 const players=[a,r];
 if(k===19||k===20)players.push(player('e',1-side,end-(d-1)*sign,y));
 const start=beginTurn({width:26,height:15,half:1,activeSide:side,turns:[0,0],score:[0,0],rerolls:[0,0],players,ball:{kind:'carried',playerId:'a'}});
 const t={...start,match:{...start.match,players}};
 const actual=chooseReceiverHandoff(t,'r',{rain:layout===35});
 const native=Number(result.match(/(?:^|[:,])getProbability=([^,]+)/)?.[1]);
 assert.ok(Number.isFinite(native),'missing native probability');
 const same=Math.abs((actual?.probability??0)-native)<1e-8;
 if(cases.has(layout)){total++;if(same)matched++;}
 if(actual){
  assert.equal(actual.action.playerId,'a');assert.equal(actual.action.targetId,'r');
  const q=actual.action.path.at(-1)?.destination??a.position;
  assert.equal(Math.max(Math.abs(q.x-r.position.x),Math.abs(q.y-r.position.y)),1);
 }
 if([27,28,29].includes(layout))assert.equal(actual,undefined,'ineligible receiver must never be proposed');
 console.log('D06_HANDOFF '+JSON.stringify({side,layout,native,v4:actual?.probability??0,same,scope:cases.has(layout)?'ordinary':'diagnostic',movement:actual?.movementProbability,catch:actual?.catchProbability}));
}
console.log('D06 ordinary handoff probability '+matched+'/'+total);
assert.equal(total,26,'ordinary handoff matrix incomplete');
assert.equal(matched,total,'ordinary handoff probability divergence');
