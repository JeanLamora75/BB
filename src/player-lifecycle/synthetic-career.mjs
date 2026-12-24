import {generateCareerStatistics} from './career-statistics.mjs';
import {unlockProgression,applyAutomaticImprovements,sportingValue,validateProgression,experience} from './progression.mjs';

/** Build a new player's sporting history from the initial profile. */
export function generateSyntheticCareer(profile,skills,config,{rank,rng=Math.random}={}){
  const stats=generateCareerStatistics(profile,config,{rank,rng});
  const player={
    ...stats,
    ma:profile.ma,st:profile.st,ag:profile.ag,av:profile.av,
    skills:[...profile.skills],
    value:profile.cost,
    progression:unlockProgression(stats.xp,{applied:[],pending:[]},rng)
  };
  const result=applyAutomaticImprovements(player,profile,skills,rng);
  validateProgression(result.progression,result.xp);
  if(result.progression.pending.length!==0||result.progression.applied.length!==experience(result.xp).level){
    throw new Error('Incomplete synthetic progression');
  }
  const level=config.levels[experience(result.xp).level];
  const {min,max}=level.age;
  const draw=rng();
  if(!Number.isFinite(draw)||draw<0||draw>=1||!Number.isInteger(min)||!Number.isInteger(max)||min<20||max>=35||max<min)throw new Error('Invalid career age');
  const age=min+Math.floor(draw*(max-min+1));
  const reputation=Math.min(100,Object.entries(config.reputation).reduce((sum,[key,weight])=>{
    if(!Number.isSafeInteger(weight)||weight<0||!Number.isSafeInteger(stats[key]))throw new Error('Invalid reputation configuration');
    return sum+stats[key]*weight;
  },0));
  const probability=level.sequelaPercent;
  if(!Number.isFinite(probability)||probability<0||probability>100)throw new Error('Invalid sequela probability');
  const injuryDraw=rng();
  if(!Number.isFinite(injuryDraw)||injuryDraw<0||injuryDraw>=1)throw new Error('Invalid career RNG');
  const niggling_injuries=stats.matches_played>0&&injuryDraw<probability/100?1:0;
  return {...result,age,reputation,niggling_injuries,value:sportingValue(profile,result.progression,skills)};
}
