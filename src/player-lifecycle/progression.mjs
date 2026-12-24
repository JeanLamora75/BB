// Shared LRB6 career rules; no database or engine dependencies.
export const thresholds = Object.freeze([6,16,31,51,76,176]);
export const ranks = Object.freeze(['beginner','experienced','veteran','rising_star','star','superstar','legend']);
function integer(n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('Expected nonnegative integer');
  return n;
}
export function experience(xp) {
  const level = thresholds.filter(t => integer(xp) >= t).length;
  return {level, rank:ranks[level]};
}
export function certifiedSpp(stats) {
  const fields = {completedPasses:1,interceptions:2,casualtiesCredited:2,touchdowns:3,eligibleMvpAwards:5};
  let total=0, unknown=false;
  for (const [key,weight] of Object.entries(fields)) {
    if (stats[key] == null) unknown=true;
    else total += integer(stats[key])*weight;
  }
  return unknown ? null : integer(total);
}
function validateRoll(roll) {
  if (!Array.isArray(roll) || roll.length!==2 || !roll.every(d=>Number.isInteger(d)&&d>=1&&d<=6)) throw new Error('Invalid 2D6 roll');
}
export function validateProgression(progression,xp) {
  const {applied,pending}=progression;
  if (!Array.isArray(applied)||!Array.isArray(pending)) throw new Error('Invalid progression');
  const all=[...applied,...pending];
  if(all.length>experience(xp).level) throw new Error('Locked improvement');
  all.forEach((entry,i)=>{
    if(entry.level!==i+1) throw new Error('Invalid improvement order');
    validateRoll(entry.roll);
    if(i<applied.length && (!entry.choice || !['skill','stat'].includes(entry.choice.type))) throw new Error('Invalid applied choice');
    if(i>=applied.length && entry.choice!==undefined) throw new Error('Pending choice already set');
  });
}
export function unlockProgression(xp,progression,rng=Math.random) {
  validateProgression(progression,xp);
  const applied=progression.applied.map(e=>({...e,roll:[...e.roll],choice:{...e.choice}}));
  const pending=progression.pending.map(e=>({...e,roll:[...e.roll]}));
  const die=()=>{const n=rng();if(!Number.isFinite(n)||n<0||n>=1)throw new Error('Invalid RNG');return 1+Math.floor(n*6);};
  for(let level=applied.length+pending.length+1;level<=experience(xp).level;level++) pending.push({level,roll:[die(),die()]});
  return {applied,pending};
}
export function legalChoices(player,profile,skills) {
  validateProgression(player.progression,player.xp);
  const next=player.progression.pending[0];
  if(!next)return [];
  const [a,b]=next.roll;
  const normal=profile.normalAccess;
  const categories=a===b?[...normal,...profile.doubleAccess]:normal;
  const choices=skills.filter(s=>categories.includes(s.category)&&!player.skills.includes(s.id)).map(s=>({type:'skill',id:s.id}));
  const stats=a+b===10?['ma','av']:a+b===11?['ag']:a+b===12?['st']:[];
  for(const id of stats){
    const increases=player.progression.applied.filter(e=>e.choice.type==='stat'&&e.choice.id===id).length;
    if(increases<2&&profile[id]+increases<10&&player[id]<10)choices.push({type:'stat',id});
  }
  return choices;
}
export function applyImprovement(player,profile,skills,level,choice) {
  const next=player.progression.pending[0];
  if(!next||next.level!==level||!legalChoices(player,profile,skills).some(c=>c.type===choice?.type&&c.id===choice?.id))throw new Error('Illegal improvement');
  const selected={type:choice.type,id:choice.id};
  const result={...player,skills:[...player.skills],progression:{applied:[...player.progression.applied,{level,roll:[...next.roll],choice:selected}],pending:player.progression.pending.slice(1)}};
  if(selected.type==='skill')result.skills.push(selected.id);
  else result[selected.id]++;
  return result;
}
