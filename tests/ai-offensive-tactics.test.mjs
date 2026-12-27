import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {carrierLaneValue} from '../dist/ai/block-evaluation.js';
import {evaluatePath,recoverySupport,forwardLane} from '../dist/ai/evaluation.js';
import {cell} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {offensiveLaneGain,offensiveUrgency,supportPosition} from '../dist/ai/offense.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const tactic=id=>createTacticalContext(catalog.tactics.find(t=>t.id===id));
const view=(id,attackX=25)=>({attackX,side:0,bonus:false,ball:{kind:'loose',cell:cell(10,7)},players:[],match:{half:1,turns:[1,0],score:[0,0],tactic:tactic(id)}});
test('left and right preferences mirror across pitch and attacking direction',()=>{
 const from=cell(10,7),left=cell(10,3),right=cell(10,11);
 assert.ok(offensiveLaneGain(view('off_left'),from,left)>offensiveLaneGain(view('off_left'),from,right));
 assert.equal(offensiveLaneGain(view('off_left'),from,left),offensiveLaneGain(view('off_right'),from,right));
 assert.equal(offensiveLaneGain(view('off_left',0),from,right),offensiveLaneGain(view('off_left'),from,left));
});
test('axial and spread strategies prefer different lanes',()=>{
 const from=cell(10,7),to=cell(10,11);
 assert.ok(offensiveLaneGain(view('off_axial'),from,to)<0);
 assert.ok(offensiveLaneGain(view('off_spread'),from,to)>0);
 assert.equal(offensiveLaneGain({attackX:25},from,to),0);
});
test('tempo and risk modify urgency without changing neutral defaults',()=>{
 const axial=offensiveUrgency(view('off_axial')),spread=offensiveUrgency(view('off_spread'));
 assert.ok(axial.progress<spread.progress);
 assert.ok(axial.risk>spread.risk);
 assert.deepEqual(offensiveUrgency({side:0,bonus:false,match:{half:1,turns:[1,0],score:[0,0]}}),{remaining:8,progress:1,risk:1});
});

test('carrier urgency increases with distance, reduced mobility and fewer turns',()=>{
 const make=(x,ma,turn,score=[0,0])=>{
  const v=view('off_balanced');
  return {...v,ball:{kind:'held',player:0},players:[{id:0,side:0,cell:cell(x,7),status:'standing',activated:false,player:{profile:{ma}}}],match:{...v.match,turns:[turn,0],score}};
 };
 const near=offensiveUrgency(make(20,6,5)),far=offensiveUrgency(make(8,6,5)),slow=offensiveUrgency(make(8,4,5));
 assert.ok(far.progress>near.progress);
 assert.ok(slow.progress>far.progress);
 assert.ok(slow.risk<far.risk);
 assert.ok(offensiveUrgency(make(8,6,6)).progress>far.progress);
 assert.ok(offensiveUrgency(make(8,6,5,[1,0])).progress<far.progress);
});

test('mobile support prefers future cage corners to obstructing the carrier',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1;
  const carrier={id:0,side:0,cell:cell(12,7),status:'standing',player:{profile:{ma:6}}};
  const v={...view('off_axial',attackX),players:[carrier,{id:16,side:1,cell:cell(12+4*dir,7),status:'standing'}]};
  const corner=cell(12+dir,8),obstruction=cell(12+dir,7);
  assert.ok(supportPosition(v,carrier,corner,1)>supportPosition(v,carrier,obstruction,1));
  assert.ok(supportPosition(v,carrier,corner,1)>supportPosition(v,carrier,cell(12-dir,8),1));
 }
});

test('removing a forward obstacle is more valuable than unrelated contact',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1;
  const carrier={id:0,side:0,cell:cell(12,7),status:'standing',player:{profile:{ma:6}}};
  const v={...view('off_axial',attackX),ball:{kind:'held',player:0},players:[carrier,
   {id:16,side:1,cell:cell(12+dir,7),status:'standing'},
   {id:17,side:1,cell:cell(12+3*dir,7),status:'standing'},
   {id:18,side:1,cell:cell(12,12),status:'standing'}]};
  assert.ok(carrierLaneValue(v,16)>carrierLaneValue(v,17));
  assert.ok(carrierLaneValue(v,17)>carrierLaneValue(v,18));
  assert.equal(carrierLaneValue(v,18),0);
  assert.equal(carrierLaneValue({...v,match:undefined},16),0);
 }
});

test('pickup evaluation favors reliable recovery and protected destinations',()=>{
 const unit={id:0,side:0,cell:cell(9,7),status:'standing',spent:0,activated:false,player:{profile:{ma:6,st:3,ag:3,av:8,skills:[]}}};
 const v={...view('off_balanced'),ball:{kind:'loose',cell:cell(10,7)},players:[unit,{id:16,side:1,cell:cell(11,8),status:'standing'}]};
 const path={player:0,destination:cell(10,7),steps:[{kind:'step',to:cell(10,7)}],spent:1,success:5/6,hasBall:true};
 assert.ok(evaluatePath(v,{...path,success:35/36}).total>evaluatePath(v,path).total);
 assert.ok(evaluatePath(v,{...path,destination:cell(10,6)}).total>evaluatePath(v,path).total);
 assert.ok(recoverySupport(v,0,cell(10,6))>recoverySupport(v,0,cell(8,7)));
 assert.equal(recoverySupport({...v,match:undefined},0,cell(10,6)),0);
});

test('forward lanes favor free axial squares and avoid occupied or marked squares',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1,at=cell(12,7);
  const v={...view('off_axial',attackX),ball:{kind:'held',player:0},players:[{id:0,side:0,cell:at,status:'standing'}]};
  const blocker={id:1,side:0,cell:cell(12+dir,7),status:'standing'};
  const marked={id:16,side:1,cell:cell(12+2*dir,7),status:'standing'};
  assert.equal(forwardLane(v,0,at),6);
  assert.equal(forwardLane({...v,players:[...v.players,blocker]},0,at),5);
  assert.equal(forwardLane({...v,players:[...v.players,marked]},0,at),4);
  assert.equal(forwardLane({...v,players:[...v.players,...[-1,0,1].map((dy,i)=>({id:i+1,side:0,cell:cell(12+dir,7+dy),status:'standing'}))]},0,at),0);
  assert.equal(forwardLane({...v,match:undefined},0,at),0);
  assert.equal(forwardLane({...v,bonus:true},0,at),0);
  assert.equal(forwardLane(v,0,cell(attackX,7)),0);
  assert.equal(forwardLane(v,0,cell(12,0)),6);
  assert.equal(forwardLane(v,0,cell(12,14)),6);
 }
});

test('support avoids obstructing the carrier even without opponents',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1;
  const carrier={id:0,side:0,cell:cell(12,7),status:'standing',player:{profile:{ma:6}}};
  const v={...view('off_axial',attackX),players:[carrier]};
  assert.ok(supportPosition(v,carrier,cell(12+dir,8),1)>supportPosition(v,carrier,cell(12+dir,7),1));
 }
});
test('support preserves the last unoccupied forward square',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1;
  const carrier={id:0,side:0,cell:cell(12,7),status:'standing',player:{profile:{ma:6}}};
  const at=cell(12+dir,8);
  const v={...view('off_axial',attackX),players:[carrier]};
  const closed={...v,players:[carrier,...[-1,0].map((dy,i)=>({id:i+2,side:0,cell:cell(12+dir,7+dy),status:'standing'}))]};
  assert.ok(supportPosition(closed,carrier,at,1)<supportPosition(v,carrier,at,1));
  assert.equal(supportPosition({...closed,match:undefined},carrier,at,1),supportPosition({...v,match:undefined},carrier,at,1));
 }
});
test('knockdown value reflects forward tackle zones removed',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1;
  const carrier={id:0,side:0,cell:cell(12,7),status:'standing',player:{profile:{ma:6}}};
  const v={...view('off_axial',attackX),ball:{kind:'held',player:0},players:[carrier,
   {id:16,side:1,cell:cell(12+2*dir,7),status:'standing'},
   {id:17,side:1,cell:cell(12+3*dir,7),status:'standing'}]};
  assert.ok(carrierLaneValue(v,16)>carrierLaneValue(v,17));
  const closed={...v,players:[...v.players,...[-1,0,1].map((dy,i)=>({id:i+1,side:0,cell:cell(12+dir,7+dy),status:'standing'}))]};
  assert.equal(carrierLaneValue(closed,16),carrierLaneValue(closed,17));
 }
});

test('reliable forward carrier progress earns a bounded breach bonus',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1,from=cell(12,7);
  const carrier={id:0,side:0,cell:from,status:'standing',spent:0,activated:false,player:{profile:{ma:6}}};
  const v={...view('off_balanced',attackX),ball:{kind:'held',player:0},players:[carrier]};
  const path=(dx,dy,success=1)=>({player:0,destination:cell(12+dx*dir,7+dy),steps:[],spent:Math.max(Math.abs(dx),Math.abs(dy)),success,hasBall:true});
  assert.equal(evaluatePath(v,path(4,0)).lane,8);
  assert.equal(evaluatePath(v,path(4,0,.5)).lane,4);
  assert.equal(evaluatePath(v,path(2,0)).lane,4);
  assert.equal(evaluatePath(v,path(5,0)).lane,8);
  assert.equal(evaluatePath(v,path(0,1)).lane,0);
  assert.equal(evaluatePath(v,path(-1,0)).lane,0);
  assert.equal(evaluatePath({...v,match:undefined},path(4,0)).lane,0);
  assert.equal(evaluatePath(v,path(attackX===25?13:12,0)).lane,0);
 }
});

test('loose ball support anticipates nearby threats without redundant marking',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1,ball=cell(10,7),at=cell(10+dir,7);
  const unit={id:0,side:0,cell:cell(10,10),status:'standing'};
  const threat={id:16,side:1,cell:cell(10+2*dir,7),status:'standing'};
  const v={...view('off_balanced',attackX),ball:{kind:'loose',cell:ball},players:[unit,threat]};
  assert.equal(recoverySupport(v,0,at),4);
  assert.equal(recoverySupport({...v,players:[unit]},0,at),0);
  assert.ok(recoverySupport({...v,players:[unit,threat,{id:1,side:0,cell:cell(10+dir,8),status:'standing'}]},0,at)<4);
  assert.equal(recoverySupport({...v,match:undefined},0,at),0);
 }
});
test('pickup destination protection rewards screened threats',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1,ball=cell(10,7);
  const unit={id:0,side:0,cell:cell(10-dir,7),status:'standing',spent:0,activated:false,player:{profile:{ma:6,st:3,ag:3,av:8,skills:[]}}};
  const threat={id:16,side:1,cell:cell(10+2*dir,7),status:'standing'};
  const screen={id:1,side:0,cell:cell(10+2*dir,8),status:'standing'};
  const v={...view('off_balanced',attackX),ball:{kind:'loose',cell:ball},players:[unit,threat]};
  const p={player:0,destination:ball,steps:[{kind:'step',to:ball}],spent:1,success:1,hasBall:true};
  assert.ok(evaluatePath({...v,players:[unit,threat,screen]},p).protection>evaluatePath(v,p).protection);
 }
});
test('counterattack bonus counts only forward progress after pickup and is capped',()=>{
 for(const attackX of [25,0]){
  const dir=attackX===25?1:-1,ball=cell(10,7);
  const unit={id:0,side:0,cell:cell(10-2*dir,7),status:'standing',spent:0,activated:false,player:{profile:{ma:6,st:3,ag:3,av:8,skills:[]}}};
  const v={...view('off_balanced',attackX),ball:{kind:'loose',cell:ball},players:[unit]};
  const lane=(dx,context=v)=>evaluatePath(context,{player:0,destination:cell(10+dx*dir,7),steps:[],spent:Math.abs(dx)+2,success:1,hasBall:true}).lane;
  assert.equal(lane(0),0);
  assert.equal(lane(-1),0);
  assert.equal(lane(2),4);
  assert.equal(lane(4),8);
  assert.equal(lane(5),8);
  assert.equal(lane(2,{...v,match:undefined}),0);
 }
});
