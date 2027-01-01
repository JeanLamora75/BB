import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {beginTurn} from "./activation.js";
import type {Player,MatchState} from "./state.js";
import {DrefsanteDecisionExclusions} from "./drefsante-action-availability.js";
import {collectNativeLooseBlitz} from "./drefsante-loose-combat.js";
import {chooseNativeOrdinaryCombat,compareNativeCombat,collectNativeLocalCombat} from "./drefsante-ordinary-decision.js";
import {chooseNativeThrallPreparation,chooseNativeReallyStupidPreparation,chooseNativeBlockPreparation} from "./drefsante-block-preparation.js";
import {ReachCache} from "./reach-cache.js";

test("D12 direct native Blitz decision matrix",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>/^ORACLE\|D12[BM]\|/.test(l));
 assert.equal(rows.length,72);
 const failures:string[]=[];
 for(const row of rows){
  const [,mode,id,sa,sb,gap,threshold,count,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,y:number,st:number,skills:string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players=[p("a",0,10-Number(gap),7,Number(sa),["Block"]),p("b",1,11,7,Number(sb),[]),p("c",0,17,7,3,["Block"]),p("d",1,18,7,3,[])];
  if(Number(id)%2===1)players.push(p("e",0,8,5,3,["Guard"]));
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players};
  const t=beginTurn(m),ex=new DrefsanteDecisionExclusions(),cache=new ReachCache();
  const candidates=collectNativeLooseBlitz(t,ex,{},undefined,cache);
  const index=(q:{x:number;y:number})=>q.y*26+q.x;
  const local=mode==='D12M'?collectNativeLocalCombat(t,ex,{},cache):[];
  const decision=chooseNativeOrdinaryCombat([...local,...candidates],Number(threshold),Number(threshold),c=>{
   const a=players.find(p=>p.id===c.action.playerId)!,b=players.find(p=>p.id===c.action.targetId)!;
   const path=c.action.kind==="blitz"?c.action.path:[];
   const bestBlitzer=[...candidates].sort(compareNativeCombat).find(b=>b.action.playerId!==a.id)?.action.playerId;
   return chooseNativeBlockPreparation(t,a,b,path.at(-1)?.destination??a.position!,c.action.kind==='blitz',Number(threshold),ex,{bestBlitzer,blitzPath:new Set([index(a.position!),...path.map(e=>index(e.destination))])},cache);
  },()=>undefined);
  const action=decision?.action;
  const actualKind=action?.kind==="blitz"?"BLITZ":action?.kind==="move"?"MOVE_AND_FINISH":action?.kind==="block"?"BLOCK":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const start=players.find(p=>p.id===actualActor)?.position;
  // Native Blitz paths append the defender square; V4 stores it as targetId.
  // Compare both the approach and the actual strike target.
  const target=action?.kind==="blitz"?players.find(p=>p.id===action.targetId)?.position:undefined;
  const actualPath=action?.kind==="block"&&start?String(index(players.find(p=>p.id===action.targetId)!.position!)):action&&"path" in action&&start?[index(start),...action.path.map(e=>index(e.destination)),...(target?[index(target)]:[])].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path||candidates.length!==Number(count))failures.push(mode+":"+id+": native "+[count,kind,actor,path].join("|")+" V4 "+[candidates.length,actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

test("D12 native specialized attack selection",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12P|"));
 assert.equal(rows.length,32);
 const failures:string[]=[];
 for(const row of rows){
  const [,,id,skill,prone,helper,blitz,threshold,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,st:number,skills:string[]):Player=>({id,side,position:{x,y:7},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players=[p("a",0,10,5,skill==="-"?["Block"]:["Block",skill]),p("b",1,11,3,[])];
  if(prone==="true")players[0]={...players[0],posture:"prone"};
  if(helper==="true")players.push(p("h",0,9,3,[]));
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players};
  const t=beginTurn(m),ex=new DrefsanteDecisionExclusions(),cache=new ReachCache();
  const options={};
  const candidates=blitz==="true"?collectNativeLooseBlitz(t,ex,options,undefined,cache):collectNativeLocalCombat(t,ex,options,cache);
  const index=(q:{x:number;y:number})=>q.y*26+q.x;
  const decision=chooseNativeOrdinaryCombat(candidates,Number(threshold),Number(threshold),c=>{
   const a=players.find(p=>p.id===c.action.playerId)!,b=players.find(p=>p.id===c.action.targetId)!;
   const steps=c.action.kind==="blitz"?c.action.path:[];
   return chooseNativeBlockPreparation(t,a,b,steps.at(-1)?.destination??a.position!,c.action.kind==="blitz",Number(threshold),ex,{blitzPath:new Set([index(a.position!),...steps.map(e=>index(e.destination))])},cache);
  },()=>undefined);
  const action=decision?.action;
  const actualKind=action?.kind==="blitz"?"BLITZ":action?.kind==="block"?"BLOCK":action?.kind==="move"?"MOVE_AND_FINISH":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const start=players.find(p=>p.id===actualActor)?.position;
  const target=action?.kind==="blitz"||action?.kind==="block"?players.find(p=>p.id===action.targetId)?.position:undefined;
  const actualPath=action?.kind==="block"&&target?String(index(target)):action&&"path" in action&&start?[index(start),...action.path.map(e=>index(e.destination)),...(target?[index(target)]:[])].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path)failures.push(id+": native "+[kind,actor,path].join("|")+" V4 "+[actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

test("D12 direct native Really Stupid preparation",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12R|"));
 assert.equal(rows.length,24);
 const failures:string[]=[];
 for(const row of rows){
  const [,,id,x,y,stupid,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,y:number,st:number,skills:string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players=[p("a",0,10,7,5,stupid==="true"?["Block","ReallyStupid"]:["Block"]),p("b",1,11,7,3,[]),p("h",0,Number(x),Number(y),3,[])];
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players};
  const action=chooseNativeReallyStupidPreparation(beginTurn(m),players[0],new DrefsanteDecisionExclusions());
  const actualKind=action?.kind==="move"?"MOVE_AND_FINISH":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const actualPath=action?.kind==="move"?[Number(y)*26+Number(x),...action.path.map(e=>e.destination.y*26+e.destination.x)].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path)failures.push(id+": native "+[kind,actor,path].join("|")+" V4 "+[actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

test("D12 direct native stationary Thrall preparation",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12T|"));
 assert.equal(rows.length,24);
 const failures:string[]=[];
 for(const row of rows){
  const [,,id,x,y,vampire,carrier,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,y:number,st:number,skills:string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players:Player[]=[{...p("a",0,10,7,5,["Block","BloodLust"]),rosterTeam:vampire==="true"?"Vampire":"Human"},p("b",1,11,7,3,[]),{...p("h",0,Number(x),Number(y),3,[]),rosterType:vampire==="true"?"Thrall":"Lineman",av:vampire==="true"?7:8}];
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:carrier==="true"?{kind:"carried",playerId:"a"}:{kind:"offPitch"},players};
  const action=chooseNativeThrallPreparation(beginTurn(m),players[0],new DrefsanteDecisionExclusions());
  const actualKind=action?.kind==="move"?"MOVE_AND_FINISH":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const actualPath=action?.kind==="move"?[Number(y)*26+Number(x),...action.path.map(e=>e.destination.y*26+e.destination.x)].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path)failures.push(id+": native "+[kind,actor,path].join("|")+" V4 "+[actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

test("D12 direct native future Blitz Thrall preparation",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12U|"));
 assert.equal(rows.length,12);
 const failures:string[]=[];
 for(const row of rows){
  const [,,id,x,y,vampire,carrier,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,y:number,st:number,skills:string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players:Player[]=[{...p("a",0,8,7,5,["Block","BloodLust"]),rosterTeam:vampire==="true"?"Vampire":"Human"},p("b",1,11,7,3,[]),{...p("h",0,Number(x),Number(y),3,[]),rosterType:vampire==="true"?"Thrall":"Lineman",av:vampire==="true"?7:8}];
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:carrier==="true"?{kind:"carried",playerId:"a"}:{kind:"offPitch"},players};
  const action=chooseNativeThrallPreparation(beginTurn(m),players[0],new DrefsanteDecisionExclusions(),{destination:{x:10,y:7},previous:{x:9,y:7}});
  const actualKind=action?.kind==="move"?"MOVE_AND_FINISH":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const actualPath=action?.kind==="move"?[Number(y)*26+Number(x),...action.path.map(e=>e.destination.y*26+e.destination.x)].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path)failures.push(id+": native "+[kind,actor,path].join("|")+" V4 "+[actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

test("D12 direct native mixed combat with possession",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>/^ORACLE\|D12V\|/.test(l));
 assert.equal(rows.length,24);
 const failures:string[]=[];
 for(const row of rows){
  const [,mode,id,sa,holder,threshold,count,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,y:number,st:number,skills:string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players=[p("a",0,8,7,Number(sa),["Block"]),p("b",1,11,7,3,[]),p("c",0,17,7,3,["Block"]),p("d",1,18,7,3,[])];
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"carried",playerId:holder},players};
  const t=beginTurn(m),ex=new DrefsanteDecisionExclusions(),cache=new ReachCache();
  const candidates=collectNativeLooseBlitz(t,ex,{},undefined,cache);
  const index=(q:{x:number;y:number})=>q.y*26+q.x;
  const local=collectNativeLocalCombat(t,ex,{},cache);
  const decision=chooseNativeOrdinaryCombat([...local,...candidates],Number(threshold),Number(threshold),c=>{
   const a=players.find(p=>p.id===c.action.playerId)!,b=players.find(p=>p.id===c.action.targetId)!;
   const path=c.action.kind==="blitz"?c.action.path:[];
   const bestBlitzer=[...candidates].sort(compareNativeCombat).find(b=>b.action.playerId!==a.id)?.action.playerId;
   return chooseNativeBlockPreparation(t,a,b,path.at(-1)?.destination??a.position!,c.action.kind==='blitz',Number(threshold),ex,{bestBlitzer,blitzPath:new Set([index(a.position!),...path.map(e=>index(e.destination))])},cache);
  },()=>undefined);
  const action=decision?.action;
  const actualKind=action?.kind==="blitz"?"BLITZ":action?.kind==="move"?"MOVE_AND_FINISH":action?.kind==="block"?"BLOCK":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const start=players.find(p=>p.id===actualActor)?.position;
  // Native Blitz paths append the defender square; V4 stores it as targetId.
  // Compare both the approach and the actual strike target.
  const target=action?.kind==="blitz"?players.find(p=>p.id===action.targetId)?.position:undefined;
  const actualPath=action?.kind==="block"&&start?String(index(players.find(p=>p.id===action.targetId)!.position!)):action&&"path" in action&&start?[index(start),...action.path.map(e=>index(e.destination)),...(target?[index(target)]:[])].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path||candidates.length!==Number(count))failures.push(mode+":"+id+": native "+[count,kind,actor,path].join("|")+" V4 "+[candidates.length,actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

test("D12 native specialized moving Blitz selection",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12W|"));
 assert.equal(rows.length,32);
 const failures:string[]=[];
 for(const row of rows){
  const [,,id,skill,prone,helper,blitz,threshold,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,st:number,skills:string[]):Player=>({id,side,position:{x,y:7},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players=[p("a",0,8,5,skill==="-"?["Block"]:["Block",skill]),p("b",1,11,3,[])];
  if(prone==="true")players[0]={...players[0],posture:"prone"};
  if(helper==="true")players.push(p("h",0,7,3,[]));
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players};
  const t=beginTurn(m),ex=new DrefsanteDecisionExclusions(),cache=new ReachCache();
  const options={};
  const candidates=blitz==="true"?collectNativeLooseBlitz(t,ex,options,undefined,cache):collectNativeLocalCombat(t,ex,options,cache);
  const index=(q:{x:number;y:number})=>q.y*26+q.x;
  const decision=chooseNativeOrdinaryCombat(candidates,Number(threshold),Number(threshold),c=>{
   const a=players.find(p=>p.id===c.action.playerId)!,b=players.find(p=>p.id===c.action.targetId)!;
   const steps=c.action.kind==="blitz"?c.action.path:[];
   return chooseNativeBlockPreparation(t,a,b,steps.at(-1)?.destination??a.position!,c.action.kind==="blitz",Number(threshold),ex,{blitzPath:new Set([index(a.position!),...steps.map(e=>index(e.destination))])},cache);
  },()=>undefined);
  const action=decision?.action;
  const actualKind=action?.kind==="blitz"?"BLITZ":action?.kind==="block"?"BLOCK":action?.kind==="move"?"MOVE_AND_FINISH":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const start=players.find(p=>p.id===actualActor)?.position;
  const target=action?.kind==="blitz"||action?.kind==="block"?players.find(p=>p.id===action.targetId)?.position:undefined;
  const actualPath=action?.kind==="block"&&target?String(index(target)):action&&"path" in action&&start?[index(start),...action.path.map(e=>index(e.destination)),...(target?[index(target)]:[])].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path)failures.push(id+": native "+[kind,actor,path].join("|")+" V4 "+[actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

import {nativeBloodLustProbability} from "./drefsante-block-metrics.js";
test("D12 direct native Blood Lust feeding probability",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12F|"));
 assert.equal(rows.length,8);
 for(const row of rows){
  const [,,id,type,carrier,adjacent,probability]=row.split("|");
  const a:Player={id:"a",side:0,position:{x:10,y:7},posture:"standing",ma:6,st:5,ag:3,av:8,skills:["Block","BloodLust"],used:false};
  const h:Player={...a,id:"h",position:{x:adjacent==="true"?9:7,y:7},st:3,skills:[],rosterType:type};
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:carrier==="true"?{kind:"carried",playerId:"h"}:{kind:"offPitch"},players:[a,h]};
  assert.ok(Math.abs(nativeBloodLustProbability(beginTurn(m),a,a.position!)-Number(probability))<1e-9,row);
 }
});

test("D12 direct native competing support Blitz matrix",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12S|"));
 assert.equal(rows.length,12);
 const failures:string[]=[];
 for(const row of rows){
  const [,mode,id,sa,sb,gap,threshold,count,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,y:number,st:number,skills:string[]):Player=>({id,side,position:{x,y},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players=[p("a",0,10-Number(gap),7,Number(sa),["Block"]),p("b",1,11,7,Number(sb),[]),p("c",0,17,7,3,["Block"]),p("d",1,18,7,3,[])];
  players.push(p("e",0,8,5,3,["Guard"]),p("f",0,9,9,3,[]));
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players};
  const t=beginTurn(m),ex=new DrefsanteDecisionExclusions(),cache=new ReachCache();
  const candidates=collectNativeLooseBlitz(t,ex,{},undefined,cache);
  const index=(q:{x:number;y:number})=>q.y*26+q.x;
  const local=mode==='D12M'?collectNativeLocalCombat(t,ex,{},cache):[];
  const decision=chooseNativeOrdinaryCombat([...local,...candidates],Number(threshold),Number(threshold),c=>{
   const a=players.find(p=>p.id===c.action.playerId)!,b=players.find(p=>p.id===c.action.targetId)!;
   const path=c.action.kind==="blitz"?c.action.path:[];
   const bestBlitzer=[...candidates].sort(compareNativeCombat).find(b=>b.action.playerId!==a.id)?.action.playerId;
   return chooseNativeBlockPreparation(t,a,b,path.at(-1)?.destination??a.position!,c.action.kind==='blitz',Number(threshold),ex,{bestBlitzer,blitzPath:new Set([index(a.position!),...path.map(e=>index(e.destination))])},cache);
  },()=>undefined);
  const action=decision?.action;
  const actualKind=action?.kind==="blitz"?"BLITZ":action?.kind==="move"?"MOVE_AND_FINISH":action?.kind==="block"?"BLOCK":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const start=players.find(p=>p.id===actualActor)?.position;
  // Native Blitz paths append the defender square; V4 stores it as targetId.
  // Compare both the approach and the actual strike target.
  const target=action?.kind==="blitz"?players.find(p=>p.id===action.targetId)?.position:undefined;
  const actualPath=action?.kind==="block"&&start?String(index(players.find(p=>p.id===action.targetId)!.position!)):action&&"path" in action&&start?[index(start),...action.path.map(e=>index(e.destination)),...(target?[index(target)]:[])].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path||candidates.length!==Number(count))failures.push(mode+":"+id+": native "+[count,kind,actor,path].join("|")+" V4 "+[candidates.length,actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});

test("D12 native combined trait and support Blitz selection",{skip:!process.env.D12_ORACLE},()=>{
 const rows=readFileSync(process.env.D12_ORACLE!,"utf8").split(/\r?\n/).filter(l=>l.startsWith("ORACLE|D12C|"));
 assert.equal(rows.length,16);
 const failures:string[]=[];
 for(const row of rows){
  const [,,id,skill,prone,helper,blitz,threshold,kind,actor,path]=row.split("|");
  const p=(id:string,side:0|1,x:number,st:number,skills:string[]):Player=>({id,side,position:{x,y:7},posture:"standing",ma:6,st,ag:3,av:8,skills,used:false});
  const players=[p("a",0,8,5,skill==="-"?["Block"]:["Block",skill]),p("b",1,11,3,[])];
  if(prone==="true")players[0]={...players[0],posture:"prone"};
  if(helper==="true")players.push(p("h",0,7,3,[]));
  players.push({...p("e",0,8,3,["Guard"]),position:{x:8,y:5}},{...p("f",0,9,3,[]),position:{x:9,y:9}});
  const m:MatchState={width:26,height:15,half:1,activeSide:0,turns:[0,0],score:[0,0],rerolls:[0,0],ball:{kind:"offPitch"},players};
  const t=beginTurn(m),ex=new DrefsanteDecisionExclusions(),cache=new ReachCache();
  const options={};
  const candidates=blitz==="true"?collectNativeLooseBlitz(t,ex,options,undefined,cache):collectNativeLocalCombat(t,ex,options,cache);
  if(id==="13")console.log("D12TRACE-V4",JSON.stringify(candidates.map(c=>({action:c.action,candidate:c}))));
  const index=(q:{x:number;y:number})=>q.y*26+q.x;
  const decision=chooseNativeOrdinaryCombat(candidates,Number(threshold),Number(threshold),c=>{
   const a=players.find(p=>p.id===c.action.playerId)!,b=players.find(p=>p.id===c.action.targetId)!;
   const steps=c.action.kind==="blitz"?c.action.path:[];
   return chooseNativeBlockPreparation(t,a,b,steps.at(-1)?.destination??a.position!,c.action.kind==="blitz",Number(threshold),ex,{bestBlitzer:[...candidates].sort(compareNativeCombat).find(b=>b.action.playerId!==a.id)?.action.playerId,blitzPath:new Set([index(a.position!),...steps.map(e=>index(e.destination))])},cache);
  },c=>{const a=players.find(p=>p.id===c.action.playerId)!;const path=c.action.kind==="blitz"?c.action.path:[];return chooseNativeReallyStupidPreparation(t,a,ex,{blitzPath:new Set(path.map(e=>index(e.destination)))},cache);});
  const action=decision?.action;
  const actualKind=action?.kind==="blitz"?"BLITZ":action?.kind==="block"?"BLOCK":action?.kind==="move"?"MOVE_AND_FINISH":action?.kind??"-";
  const actualActor=action&&"playerId" in action?action.playerId:"-";
  const start=players.find(p=>p.id===actualActor)?.position;
  const target=action?.kind==="blitz"||action?.kind==="block"?players.find(p=>p.id===action.targetId)?.position:undefined;
  const actualPath=action?.kind==="block"&&target?String(index(target)):action&&"path" in action&&start?[index(start),...action.path.map(e=>index(e.destination)),...(target?[index(target)]:[])].join(","):"-";
  if(actualKind!==kind||actualActor!==actor||actualPath!==path)failures.push(id+": native "+[kind,actor,path].join("|")+" V4 "+[actualKind,actualActor,actualPath].join("|"));
 }
 assert.deepEqual(failures,[]);
});
