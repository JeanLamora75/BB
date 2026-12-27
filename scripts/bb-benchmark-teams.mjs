import {PLAYER_PROFILES,SKILL_IDS} from '../dist/shared-references.generated.js';
function team(id,name,rerollCost,groups){
 const players=[];
 for(const [count,key] of groups){
  const p=PLAYER_PROFILES[key];
  if(!p||!['lineman','thrower','catcher','blitzer','blocker','black-orc','runner'].includes(p.position))throw Error('Unsupported benchmark profile: '+key);
  const profile=Object.freeze({role:p.position,ma:p.ma,st:p.st,ag:p.ag,av:p.av,cost:p.cost,skills:Object.freeze(p.skills.map(s=>SKILL_IDS[s]))});
  for(let i=0;i<count;i++)players.push(Object.freeze({id:id+String(players.length+1).padStart(2,'0'),profile}));
 }
 if(players.length!==12)throw Error('Expected 12 players');
 return Object.freeze({id,name,rerollCost,players:Object.freeze(players)});
}
export const BENCHMARK_TEAMS=Object.freeze([
 team('H','Humains',50000,[[6,'human_lineman'],[2,'human_thrower'],[2,'human_catcher'],[2,'human_blitzer']]),
 team('O','Orcs',60000,[[6,'orc_lineman'],[2,'orc_thrower'],[2,'orc_black_orc'],[2,'orc_blitzer']]),
 team('E','Elfes sylvains',50000,[[6,'elf_lineman'],[2,'elf_thrower'],[4,'elf_catcher']]),
 team('D','Nains',50000,[[8,'dwarf_blocker'],[2,'dwarf_runner'],[2,'dwarf_blitzer']])
]);
