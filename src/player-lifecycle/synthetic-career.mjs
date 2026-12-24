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
  return {...result,value:sportingValue(profile,result.progression,skills)};
}
