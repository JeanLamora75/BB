export const defaultTactic = Object.freeze({offensive:'off_balanced',defensive:'def_wall'});
export const positionPreferences = Object.freeze({
  frontline:['blocker','black_orc','lineman'],
  physicalSupport:['blocker','blitzer','troll_slayer'],
  mobileSupport:['blitzer','wardancer','runner'],
  ballRetriever:['thrower','runner'],
  receiver:['catcher','runner'],
  rearCover:['blitzer','runner','wardancer']
});

export function applicableSlots(tactic,n) {
  if(!tactic || !Number.isInteger(n) || n<0 || n>11) throw Error('Invalid tactic or size');
  const middle=slot=>slot.cell%26===12 && Math.floor(slot.cell/26)>=4 && Math.floor(slot.cell/26)<=10;
  return [...tactic.slots.filter(middle),...tactic.slots.filter(s=>!middle(s))].slice(0,n);
}

export function placementStats(cells,available) {
  const count=cells.length, target=8, maximum=Math.min(11,available);
  const legal=cells.every(c=>Number.isInteger(c)&&c>=0&&c<390&&c%26<13);
  const unique=new Set(cells).size===count;
  const line=cells.filter(c=>c%26===12&&Math.floor(c/26)>=4&&Math.floor(c/26)<=10).length;
  const left=cells.filter(c=>Math.floor(c/26)<4).length,right=cells.filter(c=>Math.floor(c/26)>10).length;
  const minimum=Math.min(3,count);
  const validCount=count>=target&&count<=maximum;
  return {count,target,maximum,validCount,line,left,right,minimum,legal,unique,
    valid:legal&&unique&&validCount&&line>=minimum&&left<=2&&right<=2};
}

export function applyTactic(formation,tactic,players) {
  const ids=formation.starters.map(p=>p.player_id);
  const all=[...ids,...formation.substitutes];
  if(all.length!==players.length||new Set(all).size!==all.length||all.some(id=>!players.some(p=>p.id===id)))throw Error('Invalid roster');
  const slots=applicableSlots(tactic,ids.length);
  if(!placementStats(slots.map(s=>s.cell),players.length).valid)throw Error('Invalid setup');
  const remaining=players.filter(p=>ids.includes(p.id)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const starters=slots.map(({cell,profile})=>{
    const preferences=positionPreferences[profile];
    let index=-1;
    for(const position of preferences){index=remaining.findIndex(p=>p.position_id===position);if(index>=0)break;}
    const [player]=remaining.splice(index<0?0:index,1);
    return {player_id:player.id,cell};
  });
  return {tactic_id:tactic.id,starters,substitutes:[...formation.substitutes]};
}

export function isCustomized(formation,tactic) {
  if(!tactic||formation.starters.length>11)return true;
  const occupied=new Set(formation.starters.map(s=>s.cell));
  return occupied.size!==formation.starters.length||applicableSlots(tactic,formation.starters.length).some(s=>!occupied.has(s.cell));
}
