import {CELLS,WIDTH,neighbors,SKILLS} from '../../index.js';
import {movementCheck} from '../../match/rules.js';
import {eligible,SearchBudget,type TacticalView,type Path} from '../paths.js';
import {buildReachMap,type ReachMap} from './reach-map.js';
import {carrierBlockOdds} from './defense.js';
import {DecisionPathCache} from './path-cache.js';

export type BlitzThreat=Readonly<{attacker:number;target:number;origin:number;path:Path;approach:number;knockdown:number;turnover:number}>;
export type ThreatMap=Readonly<{reach:ReachMap|null;blitzes:readonly BlitzThreat[];truncated:boolean;expanded:number;context:'projected'|'unavailable'}>;

// Fixed-board hypothesis of the next normal opposing turn, not a prediction
// of intervening actions or a legal transition of the real drive.
export function projectOpponent(view:TacticalView):TacticalView|null {
 const side=view.side===0?1:0;
 if(view.closed||view.landing||view.bonus||view.scorer!==null||view.blocked)return null;
 if(view.match&&view.match.turns[side]>=(view.match.turnsPerHalf??8))return null;
 return {...view,side,attackX:WIDTH-1-view.attackX,activation:null,used:[],blitzDone:false,
  bonus:false,bonusEligible:[],blocked:false,turnover:false,teamRerollAvailable:false,
  players:view.players.map(p=>p.side===side?{...p,activated:false,spent:0,dodgeUsed:false,leapUsed:false}:p)};
}

export function buildThreatMap(view:TacticalView,budget:SearchBudget,cache=new DecisionPathCache()):ThreatMap {
 const before=budget.used, projected=projectOpponent(view);
 if(!projected)return Object.freeze({reach:null,blitzes:Object.freeze([]),truncated:false,expanded:0,context:'unavailable'});
 const search=new SearchBudget(Math.floor(budget.remaining*0.7));
 const reach=buildReachMap(projected,search,cache);
 for(let i=0;i<search.used;i++)budget.take();
 const blitzes:BlitzThreat[]=[];
 let truncated=reach.truncated;
 outer:for(const map of reach.players){
  const actor=projected.players.find(p=>p.id===map.player)!;
  if(!eligible(projected,actor))continue;
  const profile=actor.player.profile;
  const paths=map.cells.flatMap(c=>c.paths);
  const candidates:Path[]=actor.status==='standing'?[{player:actor.id,destination:actor.cell!,steps:[],spent:0,success:1,hasBall:projected.ball.kind==='held'&&projected.ball.player===actor.id},...paths]:paths;
  for(const path of candidates){
   if(path.hasBall&&path.destination%WIDTH===projected.attackX)continue;
   if(path.spent>=profile.ma+(profile.skills.includes(SKILLS.Sprint)?3:2))continue;
   const check=movementCheck(profile.ag,0,0,path.spent,profile.ma,profile.skills.includes(SKILLS.Sprint),projected.weather);
   const approach=path.success*(check.gfi===null?1:(7-check.gfi)/6);
   for(const target of projected.players){
    if(target.side===actor.side||target.status!=='standing'||target.cell===null||!neighbors(path.destination).includes(target.cell))continue;
    if(!budget.take()){truncated=true;break outer;}
    const moved={...actor,cell:path.destination,status:'standing' as const};
    const board:TacticalView={...projected,players:projected.players.map(p=>p.id===actor.id?moved:p)};
    const odds=carrierBlockOdds(board,moved,target);
    blitzes.push(Object.freeze({attacker:actor.id,target:target.id,origin:path.destination,path:Object.freeze({...path,steps:Object.freeze(path.steps.map(s=>Object.freeze({...s})))}),approach,knockdown:approach*odds.success,turnover:1-approach+approach*odds.turnover}));
   }
  }
 }
 return Object.freeze({reach,blitzes:Object.freeze(blitzes),truncated,expanded:budget.used-before,context:'projected'});
}
