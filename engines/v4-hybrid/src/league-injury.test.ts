import {test} from "node:test";
import {strict as assert} from "node:assert";
import {casualtyEffect,prepareNextMatch,settlePlayerCasualties} from "./league-injury.js";
import {setupTeam} from "./setup.js";
import {prepareDrive} from "./drive.js";
import type {Player,MatchState} from "./state.js";
const player:Player={id:"p",side:0,position:null,posture:"standing",ma:6,st:3,ag:3,av:8,skills:[],used:true,availability:"cas"};
const full=(players:readonly Player[]):MatchState=>({width:26,height:15,half:2,turns:[8,8],score:[2,1],rerolls:[0,0],activeSide:1,players,ball:{kind:"offPitch"},recordCasualtyDetails:true});
test("all 48 D68 codes and bite sentinel",()=>{
 const expected=["badlyHurt","badlyHurt","badlyHurt","miss","niggling","dead"];
 for(let d=1;d<=6;d++)for(let u=1;u<=8;u++)assert.equal(casualtyEffect(d*10+u),d===5?["niggling","niggling","ma","ma","av","av","ag","st"][u-1]:expected[d-1]);
 assert.equal(casualtyEffect(1),"badlyHurt");assert.throws(()=>casualtyEffect(59));
});
test("combined injuries, caps, history and idempotence",()=>{
 const p=settlePlayerCasualties({...player,casualtyDice:[53,54,53,55,57,58,51,52]});
 assert.deepEqual([p.ma,p.av,p.ag,p.st,p.nigglingInjuries,p.availability],[4,7,2,2,2,"missNext"]);
 assert.deepEqual(settlePlayerCasualties(p),p);
 assert.equal(settlePlayerCasualties({...p,casualtyDice:[...p.casualtyDice!,61]}).availability,"dead");
});
test("next match excludes injured and dead, then returns only surviving players",()=>{
 const m=prepareNextMatch(full([{...player,casualtyDice:[57]},{...player,id:"dead",casualtyDice:[68]},{...player,id:"healthy",casualtyDice:[11]}]),0,[2,3]);
 assert.deepEqual(m.players.map(p=>p.availability),["missNext","dead","reserve"]);
 assert.equal(m.players[0]!.ag,2);
 assert.equal(setupTeam(m,0,true).players.filter(p=>p.position!==null).length,1);
 assert.deepEqual(prepareDrive(m,1).match.players.map(p=>p.availability),["missNext","dead","reserve"]);
 const n=prepareNextMatch(full(m.players),1,[2,3]);
 assert.deepEqual(n.players.map(p=>p.availability),["reserve","dead","reserve"]);
 assert.equal(n.players[0]!.ag,2);
 assert.throws(()=>prepareNextMatch(m,0,[2,3]),/full-time/);
});
