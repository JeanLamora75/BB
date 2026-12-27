import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cell} from '../dist/index.js';
import {createTacticalContext} from '../dist/ai/tactics.js';
import {defensiveGain} from '../dist/ai/defense.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const tactic=id=>createTacticalContext(catalog.tactics.find(t=>t.id===id));
function gain(id,from,to,reverse=false){
 const at=(x,y)=>cell(reverse?25-x:x,y);
 const unit={id:1,side:0,status:'standing',cell:at(...from)};
 const carrier={id:2,side:1,status:'standing',cell:at(12,7)};
 const v={side:0,attackX:reverse?0:25,players:[unit,carrier],...(id?{match:{tactic:tactic(id)}}:{})};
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
