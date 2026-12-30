import {onPitch,type MatchState,type Position} from "./state.js";
import {tackleZones} from "./move-checks.js";
import {agilityTarget} from "./dice.js";
export const luglDirs=[{x:-1,y:-1},{x:0,y:-1},{x:1,y:-1},{x:-1,y:0},{x:1,y:0},{x:-1,y:1},{x:0,y:1},{x:1,y:1}] as const;
export function luglLine(a:Position,b:Position):Position[]{
 let {x:x1,y:y1}=a,{x:x2,y:y2}=b;
 const steep=Math.abs(y2-y1)>Math.abs(x2-x1);
 if(steep){[x1,y1]=[y1,x1];[x2,y2]=[y2,x2];}
 const swapped=x1>x2;
 if(swapped){[x1,x2]=[x2,x1];[y1,y2]=[y2,y1];}
 const dx=x2-x1,dy=y2-y1,step=y1<y2?1:-1;
 let error=Math.trunc(dx/2),y=y1;
 const pts:Position[]=[];
 for(let x=x1;x<=x2;x++){pts.push(steep?{x:y,y:x}:{x,y});error-=Math.abs(dy);if(error<0){y+=step;error+=dx;}}
 return swapped?pts.reverse():pts;
}
export function luglInterceptor(s:MatchState,a:Position,b:Position,team:number){
 const seen=new Set<string>();let best:MatchState["players"][number]|undefined,score=Infinity;
 for(const sq of luglLine(a,b))for(const d of [...luglDirs,{x:0,y:0}]){
  const n={x:sq.x+d.x,y:sq.y+d.y},key=n.x+","+n.y;
  if(!onPitch(s,n)||seen.has(key))continue;seen.add(key);
  if(n.x<Math.min(a.x,b.x)||n.x>Math.max(a.x,b.x)||n.y<Math.min(a.y,b.y)||n.y>Math.max(a.y,b.y)||(n.x===a.x&&n.y===a.y)||(n.x===b.x&&n.y===b.y))continue;
  const p=s.players.find(p=>p.side===team&&p.posture==="standing"&&p.position?.x===n.x&&p.position.y===n.y);
  if(!p)continue;
  const v=agilityTarget(p.ag)+tackleZones(s,p.side,n);
  if(v<score){best=p;score=v;}
 }
 return best?{player:best,target:Math.min(6,score+3)}:null;
}
