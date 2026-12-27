import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {defensiveGain} from '../dist/ai/defense.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const tactic=id=>createTacticalContext(catalog.tactics.find(t=>t.id===id));
function gain(id,from,to,reverse=false,extra=[],profile,obstacles=[]){
 const at=(x,y)=>cell(reverse?25-x:x,y);
 const unit={id:1,side:0,status:'standing',cell:at(...from)};
 const carrier={id:2,side:1,status:'standing',cell:at(12,7),...(profile?{player:{profile}}:{})};
 const v={side:0,weather:'nice',attackX:reverse?0:25,players:[unit,carrier,...extra.map((p,i)=>({id:3+i,side:0,status:'standing',cell:at(...p)})),...obstacles.map((p,i)=>({id:30+i,side:1,status:'standing',cell:at(...p)}))],...(id?{match:{tactic:tactic(id)}}:{})};
 return defensiveGain(v,unit,carrier,at(...to));
}
test('boat pressures the carrier more than deep defense',()=>{
 assert.ok(gain('def_boat',[8,7],[11,7]).pressure>gain('def_deep',[8,7],[11,7]).pressure);
 assert.equal(gain(undefined,[8,7],[11,7]).pressure,16);
});
test('deep defense values a distant goal-side position more than anchor',()=>{
 assert.ok(gain('def_deep',[20,7],[5,7]).coverage>gain('def_anchor',[20,7],[5,7]).coverage);
});
test('defensive gains mirror with the direction of play',()=>{
 for(const id of ['def_wall','def_boat','def_anchor','def_chevron','def_deep'])
  assert.deepEqual(gain(id,[8,7],[11,7]),gain(id,[8,7],[11,7],true));
});

test('redundant carrier pressure vanishes after two standing markers',()=>{
 for(const reverse of [false,true]){
  const g=extra=>gain('def_wall',[8,7],[11,7],reverse,extra).pressure;
  assert.equal(g([]),16);
  assert.equal(g([[12,6]]),8);
  assert.equal(g([[12,6],[12,8]]),0);
  assert.equal(gain(undefined,[8,7],[11,7],reverse,[[12,6],[12,8]]).pressure,6);
 }
});
test('goal-side approach outranks lateral and rear approaches at equal distance',()=>{
 for(const reverse of [false,true]){
  const g=to=>gain('def_wall',[12,14],to,reverse).approach;
  assert.ok(g([9,7])>g([12,10]));
  assert.ok(g([12,10])>g([15,7]));
 }
});
test('additional goal-side defenders reduce redundant coverage reward',()=>{
 for(const reverse of [false,true]){
  const g=extra=>gain('def_wall',[20,7],[6,7],reverse,extra).coverage;
  assert.ok(g([])>g([[8,11]]));
  assert.ok(g([[8,11]])>g([[8,11],[8,3]]));
 }
});

const profile=(ma,ag=3)=>({ma,ag,skills:[]});
test('faster carriers extend the projected forward coverage',()=>{
 for(const reverse of [false,true]){
  const g=ma=>gain('def_wall',[20,7],[7,7],reverse,[],profile(ma)).coverage;
  assert.ok(g(9)>g(4));
 }
});
test('occupied first column blocks direct forward projections',()=>{
 for(const reverse of [false,true]){
  const g=obstacles=>gain('def_wall',[20,7],[9,7],reverse,[],profile(6),obstacles).coverage;
  assert.ok(g([])>g([[11,6],[11,7],[11,8]]));
 }
});
test('agile carriers retain higher projected lane value when marked',()=>{
 for(const reverse of [false,true]){
  const g=ag=>gain('def_wall',[20,7],[9,7],reverse,[[12,8]],profile(6,ag)).coverage;
  assert.ok(g(4)>g(2));
 }
});
test('direct occupation adds coverage value to a credible forward lane',()=>{
 for(const reverse of [false,true]){
  const g=to=>gain('def_wall',[20,7],to,reverse,[],profile(6)).coverage;
  assert.ok(g([9,7])>g([8,7]));
 }
});

test('marking prioritizes immediate carrier support over distant opponents',()=>{
 for(const reverse of [false,true]){
  const g=target=>gain('def_wall',[20,7],[14,7],reverse,[],undefined,[target]).coverage;
  assert.ok(g([13,7])>g([15,7]));
 }
});
test('second tackle zone earns a bounded reward on a projected lane',()=>{
 for(const reverse of [false,true]){
  const g=extra=>gain('def_wall',[20,7],[12,9],reverse,extra).coverage;
  // Only the forward square (11,8) is within the projected lanes and adjacent to the destination.
  // Existing defenders cover it without occupying it.
  const one=g([[10,9]]),two=g([[10,9],[10,8]]);
  assert.ok(Math.abs(one-3*.25*1.35)<1e-9);
  assert.equal(two,0);
 }
});
test('simultaneous contact with carrier and immediate support earns isolation reward',()=>{
 for(const reverse of [false,true]){
  const g=target=>gain('def_wall',[20,7],[13,7],reverse,[],undefined,[target]).coverage;
  assert.ok(g([12,8])-g([14,8])>3);
 }
});
test('counterattack recovery support requires pressure and declines with existing support',()=>{
 for(const reverse of [false,true]){
  const g=extra=>gain('def_wall',[20,7],[14,7],reverse,extra).coverage;
  assert.equal(g([]),0);
  assert.ok(g([[11,7]])>g([[11,7],[14,9]]));
  assert.ok(g([[11,7],[14,9]])>g([[11,7],[14,9],[14,5]]));
  assert.equal(g([[11,7],[14,9],[14,5]]),0);
 }
});

import {faceValue,assistGain} from '../dist/ai/block-evaluation.js';
function blitzView(reverse=false,x=6){
 const unit=(id,side,x,y,activated=false)=>({id,side,cell:cell(reverse?25-x:x,y),status:'standing',activated,player:{profile:{ma:6,st:3,ag:3,skills:[]}}});
 return {unit,v:{side:0,attackX:reverse?0:25,used:[],bonus:false,ball:{kind:'held',player:2},match:{tactic:tactic('def_wall')},players:[unit(1,0,x+1,7),unit(2,1,x,7)]}};
}
test('carrier knockdown urgency increases toward own end zone only with defensive tactics',()=>{
 for(const reverse of [false,true]){
  const near=blitzView(reverse,2).v,far=blitzView(reverse,14).v;
  assert.equal(faceValue(near,1,2,4)-faceValue(far,1,2,4),20);
  assert.equal(faceValue({...near,match:undefined},1,2,4),faceValue({...far,match:undefined},1,2,4));
  assert.equal(faceValue(near,1,2,2),faceValue(far,1,2,2));
 }
});
test('recovery readiness is capped and excludes activated or marked teammates',()=>{
 for(const reverse of [false,true]){
  const {unit,v}=blitzView(reverse);
  const g=(extra,activation)=>faceValue({...v,activation,players:[...v.players,...extra]},1,2,4);
  const a=unit(3,0,6,9),b=unit(4,0,6,5),c=unit(5,0,4,7);
  const base=g([]);
  assert.ok(Math.abs(g([a])-base-7.2)<1e-9);
  assert.equal(g([a,b]),g([a,b,c]));
  assert.equal(g([{...a,activated:true}]),base);
  assert.equal(g([a,unit(6,1,7,9)]),base);
  assert.equal(g([a],{id:1}),g([a]));
 }
});
test('support improves a safe one-step blitz only while blitz is available',()=>{
 for(const reverse of [false,true]){
  const {unit,v}=blitzView(reverse);
  const view={...v,players:[unit(1,0,8,7),unit(2,1,6,7),unit(3,0,6,10)]};
  const to=unit(3,0,6,8).cell;
  assert.ok(assistGain(view,3,to)>0);
  assert.equal(assistGain({...view,used:['blitz']},3,to),0);
  assert.equal(assistGain({...view,match:undefined},3,to),0);
 }
});
