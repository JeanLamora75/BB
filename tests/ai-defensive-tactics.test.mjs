import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {defensiveGain} from '../dist/ai/defense.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const tactic=id=>createTacticalContext(catalog.tactics.find(t=>t.id===id));
function gain(id,from,to,reverse=false,extra=[]){
 const at=(x,y)=>cell(reverse?25-x:x,y);
 const unit={id:1,side:0,status:'standing',cell:at(...from)};
 const carrier={id:2,side:1,status:'standing',cell:at(12,7)};
 const v={side:0,attackX:reverse?0:25,players:[unit,carrier,...extra.map((p,i)=>({id:3+i,side:0,status:'standing',cell:at(...p)}))],...(id?{match:{tactic:tactic(id)}}:{})};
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
