import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TEAMS,coords,cell} from '../dist/index.js';
import {snapshotLineup,selectFormation,lineupSetup} from '../dist/ai/lineup.js';
import {simulateMatch} from '../dist/ai/match.js';
import {validateSetup} from '../dist/match/rules.js';
const catalog=JSON.parse(readFileSync(new URL('../data/references/tactics.json',import.meta.url),'utf8'));
const team={...TEAMS[0],players:TEAMS[0].players.slice(0,12)};
const make=(t,off='off_left',def='def_wall')=>{
 const formation=id=>{const f=catalog.tactics.find(q=>q.id===id);return {...f,starters:f.slots.slice(0,11).map((s,i)=>({cell:s.cell,player_id:t.players[i].id})),substitutes:t.players.slice(11).map(p=>p.id)};};
 return snapshotLineup(t,{catalogVersion:'test',offensive:formation(off),defensive:formation(def)});
};
test('kickoff receiver selects offense and other side defense',()=>{
 const l=make(team);
 assert.equal(selectFormation(l,0,0).strategyId,'off_left');
 assert.equal(selectFormation(l,1,0).strategyId,'def_wall');
 assert.equal(selectFormation(l,1,1).strategyId,'off_left');
});
test('saved positions and ordered replacement remain legal in both orientations',()=>{
 const l=make(team),f=l.offensive,available=team.players.map((_,i)=>i);
 const original=lineupSetup(team,f,available,0,0);
 assert.equal(original.find(p=>p.id===0).cell,f.starters[0].cell);
 const replaced=lineupSetup(team,f,available.filter(i=>i!==0),0,0);
 assert.equal(replaced.find(p=>p.id===11).cell,f.starters[0].cell);
 const reverse=lineupSetup(team,f,available,0,1);
 for(const p of original){const [x,y]=coords(p.cell);assert.equal(reverse.find(q=>q.id===p.id).cell,cell(25-x,14-y));}
 for(let n=1;n<=available.length;n++){const a=available.slice(-n);validateSetup(0,n,lineupSetup(team,f,a,0,0).map(p=>p.cell));}
});
test('match simulation accepts saved tactics and records active strategies',()=>{
 const t=TEAMS[0],l=make(t);
 const result=simulateMatch([t,t],['A','A'],42,0,undefined,2,[l,l]);
 assert.deepEqual(result.turns,[2,2]);
 assert.ok(result.aiDiagnostics.length>0);
 assert.ok(result.aiDiagnostics.every(d=>['off_left','def_wall'].includes(d.strategyId)));
});
