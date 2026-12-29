import {distance} from "./move-checks.js";
import type {Position} from "./state.js";
/** Extension guard only; initial Leap generation is separate. */
export function redundantLeapExtension(from:Position,to:Position,grid:{
 onPitch:(p:Position)=>boolean;occupied:(p:Position)=>boolean;zones:(p:Position)=>number;
}):boolean{
 if(grid.zones(from)!==0||grid.zones(to)!==0)return false;
 if(distance(from,to)===1)return true;
 for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  if(!dx&&!dy)continue;
  const q={x:from.x+dx,y:from.y+dy};
  if(grid.onPitch(q)&&distance(q,to)===1&&!grid.occupied(q)&&grid.zones(q)===0)return true;
 }
 return false;
}
