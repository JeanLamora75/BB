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
    if(entry.choice?.type==='none' && i<applied.length){if(entry.roll!==null)throw new Error('Invalid exhausted roll');}else validateRoll(entry.roll);
    if(i<applied.length && (!entry.choice || !['skill','stat','none'].includes(entry.choice.type))) throw new Error('Invalid applied choice');
    if(i>=applied.length && entry.choice!==undefined) throw new Error('Pending choice already set');
  });
}
export function unlockProgression(xp,progression,rng=Math.random) {
  validateProgression(progression,xp);
  const applied=progression.applied.map(e=>({...e,roll:e.roll===null?null:[...e.roll],choice:{...e.choice}}));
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
  result.value=sportingValue(profile,result.progression,skills);
  return result;
}

/** Recompute sporting value from the initial profile and applied improvements only. */
export function sportingValue(profile,progression,skills) {
  let value=integer(profile.cost);
  if(!Array.isArray(progression.applied)||progression.applied.length>6)throw new Error('Invalid applied improvements');
  const known=new Set(profile.skills);
  const increases={ma:0,av:0,ag:0,st:0};
  const costs={ma:30000,av:30000,ag:40000,st:50000};
  for(const [i,entry] of progression.applied.entries()){
    if(entry.level!==i+1)throw new Error('Invalid improvement order');
    if(entry.choice?.type==='none'){if(entry.roll!==null)throw new Error('Invalid exhausted roll');continue;}
    validateRoll(entry.roll);
    const [a,b]=entry.roll;
    const {type,id}=entry.choice;
    if(type==='skill'){
      const skill=skills.find(s=>s.id===id);
      if(!skill||known.has(id))throw new Error('Invalid acquired skill');
      if(profile.normalAccess.includes(skill.category))value+=20000;
      else if(a===b&&profile.doubleAccess.includes(skill.category))value+=30000;
      else throw new Error('Illegal skill access');
      known.add(id);
    }else if(type==='stat'){
      const allowed=a+b===10?['ma','av']:a+b===11?['ag']:a+b===12?['st']:[];
      if(!allowed.includes(id)||++increases[id]>2||profile[id]+increases[id]>10)throw new Error('Illegal characteristic increase');
      value+=costs[id];
    }else throw new Error('Invalid improvement type');
  }
  return integer(value);
}

/** Deterministic positional preference; never invent or reroll a legal choice. */
export function automaticChoice(player,profile,skills) {
  const choices=legalChoices(player,profile,skills);
  const preferences={
    thrower:['Pass','SureHands','ag','Block','Dodge','ma'],
    catcher:['Catch','Dodge','ma','ag','Sprint','Block'],
    runner:['SureHands','ma','Block','Dodge','ag'],
    blitzer:['Block','st','Tackle','Dodge','ma','Frenzy'],
    wardancer:['Block','Dodge','ag','ma','Tackle','Leap'],
    blocker:['Block','st','Tackle','ThickSkull','av'],
    'black-orc':['Block','st','Tackle','ThickSkull','av'],
    'troll-slayer':['Block','st','Tackle','Frenzy','Dauntless'],
    lineman:['Block','Dodge','st','Tackle','ag','av']
  };
  const order=preferences[profile.position]??preferences.lineman;
  return order.map(id=>choices.find(c=>c.id===id)).find(Boolean)??choices[0]??null;
}
export function applyAutomaticImprovements(player,profile,skills,rng=Math.random) {
  let result=player;
  while(result.progression.pending.length){
    result=resolvePendingRoll(result,profile,skills,rng);
    if(!result.progression.pending.length)break;
    const choice=automaticChoice(result,profile,skills);
    if(!choice)break;
    result=applyImprovement(result,profile,skills,result.progression.pending[0].level,choice);
  }
  return result;
}

/** Resolve only the next level, using the current player after previous choices.
 * Sampling uniformly from valid ordered pairs is equivalent to repeated 2D6
 * until a legal result, without an unbounded loop.
 */
export function resolveNextRoll(player,profile,skills,rng=Math.random) {
  validateProgression(player.progression,player.xp);
  const next=player.progression.pending[0];
  if(!next||legalChoices(player,profile,skills).length)return player;
  const valid=[];
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
    const candidate={...player,progression:{...player.progression,pending:[{...next,roll:[a,b]},...player.progression.pending.slice(1)]}};
    if(legalChoices(candidate,profile,skills).length)valid.push(candidate);
  }
  if(valid.length){
    const n=rng();
    if(!Number.isFinite(n)||n<0||n>=1)throw new Error('Invalid RNG');
    return valid[Math.floor(n*valid.length)];
  }
  return {...player,progression:{applied:[...player.progression.applied,{level:next.level,roll:null,choice:{type:'none'}}],pending:player.progression.pending.slice(1)}};
}
export function resolvePendingRoll(player,profile,skills,rng=Math.random){
  let result=player;
  while(result.progression.pending.length){
    const count=result.progression.pending.length;
    result=resolveNextRoll(result,profile,skills,rng);
    if(result.progression.pending.length===count)break;
  }
  return result;
}
