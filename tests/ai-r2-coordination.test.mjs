import test from 'node:test';
import assert from 'node:assert/strict';
import {cell,TEAMS,SKILLS} from '../dist/index.js';
import {Drive} from '../dist/match/drive.js';
import {evaluatePath} from '../dist/ai/evaluation.js';
import {fallback} from '../dist/ai/fallback.js';
const xy=[[12,5],[12,6],[12,7],[10,0],[10,1],[9,4],[9,5],[9,6],[8,7],[8,8],[8,9]];
const setup=[xy.map(([x,y],id)=>({id,cell:cell(x,y)})),xy.map(([x,y],id)=>({id:id+16,cell:cell(25-x,y)}))];
const base=()=>new Drive({teams:[TEAMS[0],TEAMS[0]],first:0,seed:1,weather:'nice',setup,ballCell:cell(7,7)}).tacticalView();
function fixture(side=0,positions=[[0,8,7],[1,5,7],[16,12,7]]){
 const flip=x=>side===0?x:25-x,swap=id=>side===0?id:id<16?id+16:id-16;
 const v=base(),players=v.players.map(p=>{
 const entry=positions.find(q=>swap(q[0])===p.id);
 return entry?{...p,cell:cell(flip(entry[1]),entry[2]),status:'standing',activated:entry[0]===0}:{...p,cell:null,status:'reserve',activated:false};
 });
 return {...v,side,attackX:side===0?25:0,players,ball:{kind:'held',player:swap(0)}};
}
const path=(id,x,y,success=1,spent=3)=>({player:id,destination:cell(x,y),steps:[{kind:'step',to:cell(x,y)}],spent,success,hasBall:false});
test('R2-05: remote support approaches carrier, cage corner and safe forward screen gain value',()=>{
 const v=fixture(),near=path(1,7,6),screen=path(1,10,7,1,5);
 assert.ok(evaluatePath(v,near).protection>0);
 assert.ok(evaluatePath(v,screen).protection>0);
 assert.ok(evaluatePath(v,path(1,6,7)).protection>0);
 assert.ok(evaluatePath(v,near).total>evaluatePath(v,path(1,4,7)).total);
 const r=fallback(v);assert.equal(r.decision.kind,'move');assert.equal(r.decision.path.player,1);
});
test('R2-05: existing cage corner cannot earn value by shuffling to equivalent corner',()=>{
 const v=fixture(0,[[0,8,7],[1,7,6],[16,12,7]]);
 assert.ok(evaluatePath(v,path(1,7,8,1,2)).protection<=0);
 assert.ok(evaluatePath(v,path(1,6,6)).protection<0);
});
test('R2-05: mirrored screen and support values match',()=>{
 const a=fixture(),b=fixture(1);
 assert.equal(evaluatePath(a,path(1,10,7,1,5)).protection,evaluatePath(b,path(17,15,7,1,5)).protection);
});
test('R2-06: available receiver with Catch gains useful forward reception position',()=>{
 const v=fixture(0,[[0,8,7],[1,9,10],[16,20,7]]);
 const view={...v,players:v.players.map(p=>p.id===1?{...p,player:{...p.player,profile:{...p.player.profile,skills:[SKILLS.Catch]}}}:p)};
 const good=evaluatePath(view,path(1,12,10,1,3)),back=evaluatePath(view,path(1,7,10,1,2));
 assert.ok(good.receiving>0);assert.ok(good.total>back.total);
 const marked={...view,players:view.players.map(p=>p.id===16?{...p,cell:cell(13,10)}:p)};
 assert.ok(evaluatePath(marked,path(1,12,10)).receiving<good.receiving);
});
