import {certifiedSpp,experience,thresholds,ranks} from './progression.mjs';
const keys=['completions','interceptions','casualties','touchdowns','mvp_awards'];
const points=[1,2,2,3,5];
function draw(rng,n){
  const x=rng();
  if(!Number.isFinite(x)||x<0||x>=1||!Number.isSafeInteger(n)||n<1)throw Error('Invalid career draw');
  return Math.floor(x*n);
}
function weighted(weights,rng){
  if(weights.some(w=>!Number.isSafeInteger(w)||w<0))throw Error('Invalid career weights');
  let n=draw(rng,weights.reduce((a,b)=>a+b,0));
  return weights.findIndex(w=>(n-=w)<0);
}
export function generateCareerStatistics(profile,config,{rank,rng=Math.random}={}){
  const level=rank===undefined?weighted(config.levels.map(l=>l.weight),rng):ranks.indexOf(rank);
  const entry=config.levels[level];
  if(!entry||entry.id!==ranks[level])throw Error('Invalid career rank');
  const {min,max}=entry.matches;
  const matches= min+draw(rng,max-min+1);
  const low=level===0?0:thresholds[level-1];
  // Legends have no game-rule SPP cap; use a bounded synthetic sampling range.
  const high=level===6?low+matches:thresholds[level]-1;
  const weights=config.eventWeights[profile.id]??config.eventWeights[profile.position]??config.eventWeights.lineman;
  if(weights.length!==keys.length||weights.some(w=>!Number.isSafeInteger(w)||w<0))throw Error('Invalid event weights');
  const stats={matches_played:matches,completions:0,interceptions:0,casualties:0,touchdowns:0,mvp_awards:0,knockouts:0,kills:0,catches:0,ejections:0};
  if(matches===0){if(low!==0)throw Error('Experienced career requires matches');return {...stats,xp:0};}
  // Reachability by remaining SPP and available MVPs; no rejection loop.
  const mvpCap=weights[4]>0?Math.min(matches,Math.floor(high/5)):0;
  const reachable=Array.from({length:mvpCap+1},()=>new Uint8Array(high+1));
  for(let m=0;m<=mvpCap;m++){
    reachable[m][0]=1;
    for(let n=1;n<=high;n++){
      reachable[m][n]=points.some((p,i)=>weights[i]>0&&n>=p&&(i===4?m>0&&reachable[m-1][n-p]:reachable[m][n-p]))?1:0;
    }
  }
  const targets=[];
  for(let n=low;n<=high;n++)if(reachable[mvpCap][n])targets.push(n);
  if(!targets.length)throw Error('Career configuration cannot reach requested rank');
  let remaining=targets[draw(rng,targets.length)],m=mvpCap;
  while(remaining>0){
    const eligible=weights.map((w,i)=>remaining>=points[i]&&(i===4?m>0&&reachable[m-1][remaining-points[i]]:reachable[m][remaining-points[i]])?w:0);
    const i=weighted(eligible,rng);
    stats[keys[i]]++;
    remaining-=points[i];
    if(i===4)m--;
  }
  stats.xp=certifiedSpp({completedPasses:stats.completions,interceptions:stats.interceptions,casualtiesCredited:stats.casualties,touchdowns:stats.touchdowns,eligibleMvpAwards:stats.mvp_awards});
  if(experience(stats.xp).level!==level)throw Error('Career rank mismatch');
  // Secondary events are synthetic estimates, not certified match events.
  // Position weights influence rates without excluding atypical performances.
  const secondary=config.secondary??{"catchBase":10,"catchCap":90,"knockoutBase":5,"knockoutCap":80,"ejectionPercent":3,"killPercent":2};
  const catchRate=Math.min(secondary.catchCap,secondary.catchBase+weights[3]);
  const knockoutRate=Math.min(secondary.knockoutCap,secondary.knockoutBase+weights[2]);
  for(let i=0;i<matches;i++){
    if(draw(rng,100)<catchRate)stats.catches++;
    if(draw(rng,100)<knockoutRate)stats.knockouts++;
    if(draw(rng,100)<secondary.ejectionPercent)stats.ejections++;
  }
  for(let i=0;i<stats.casualties;i++)if(draw(rng,100)<secondary.killPercent)stats.kills++;
  return stats;
}
