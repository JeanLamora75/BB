import {onPitch,type MatchState,type Position,type Player} from "./state.js";
import {distance} from "./move-checks.js";
import {dodgeCheck,rushCheck,probability} from "./dice.js";
export function prepareReachGrid(match:MatchState,player:Player,blizzard=false){
 if(!player.position||player.posture!=="standing")throw new Error("standing reach actor required");
 const size=match.width*match.height;
 const index=(p:Position)=>p.y*match.width+p.x;
 const occupied=new Uint8Array(size),zones=new Uint8Array(size);
 for(const p of match.players){
  if(!p.position||p.id===player.id)continue;
  occupied[index(p.position)]=1;
  if(p.side===player.side||p.posture!=="standing")continue;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const q={x:p.position.x+dx,y:p.position.y+dy};
   if(onPitch(match,q))zones[index(q)]!++;
  }
 }
 const dodge=new Float64Array(size);
 for(let i=0;i<size;i++)dodge[i]=probability(dodgeCheck(player.ag,zones[i]!));
 const rush=probability(rushCheck(blizzard));
 const carrier=match.ball.kind==="carried"&&match.ball.playerId===player.id;
 const terminal=(p:Position)=> (carrier&&p.x===(player.side===0?match.width-1:0))||
  (match.ball.kind==="loose"&&distance(match.ball.position,p)===0);
 return {index,occupied,zones,dodge,rush,terminal,
  stepProbability(from:Position,to:Position,spent:number){
   if(!onPitch(match,from)||!onPitch(match,to)||distance(from,to)!==1||occupied[index(to)])return 0;
   if(spent>=player.ma+(player.skills.includes("Sprint")?3:2))return 0;
   return (zones[index(from)]!?dodge[index(to)]!:1)*(spent>=player.ma?rush:1);
  }};
}
// Local ordinary-check estimates only: pickup, skill retries and team retries
// are not included. Exact execution/projection remains in the rule modules.
