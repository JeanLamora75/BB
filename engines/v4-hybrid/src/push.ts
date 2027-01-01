import {onPitch,type MatchState,type Player,type Position} from "./state.js";
export type PushStep={playerId:string;from:Position;to:Position;crowd:boolean};
const equal=(a:Position,b:Position)=>a.x===b.x&&a.y===b.y;
export function pushSquares(ap:Position,dp:Position):Position[]{
  const dx=Math.sign(dp.x-ap.x),dy=Math.sign(dp.y-ap.y);
  if(Math.max(Math.abs(dp.x-ap.x),Math.abs(dp.y-ap.y))!==1)throw new Error("invalid push origin");
  const offsets:[number,number][]=dx&&dy?[[dx,dy],[dx,0],[0,dy]]:dx?[[dx,0],[dx,1],[dx,-1]]:[[0,dy],[1,dy],[-1,dy]];
  return offsets.map(([x,y])=>({x:dp.x+x,y:dp.y+y}));
}
export type PushChoice=(state:MatchState,pushed:Player,choices:Position[])=>Position|undefined;
export function planPush(s:MatchState,ap:Position,defenderId:string,choose?:PushChoice):PushStep[]{
  const at=(q:Position)=>s.players.find(p=>p.position&&equal(p.position,q));
  const edge=(q:Position)=>Math.min(q.y,s.height-1-q.y);
  const preferred=(p:Player,qs:Position[])=>choose?.(s,p,qs)??qs.slice().sort((a,b)=>edge(a)-edge(b))[0];
  function visit(origin:Position,id:string,seen:Set<string>):PushStep[]{
    if(seen.has(id))throw new Error("cyclic chain push");
    const p=s.players.find(p=>p.id===id);
    if(!p?.position)throw new Error("missing push target");
    if(p.skills.includes("Stand Firm"))return [];
    const from=p.position,qs=pushSquares(origin,from);
    const empty=preferred(p,qs.filter(q=>onPitch(s,q)&&!at(q)));
    if(empty)return [{playerId:id,from,to:empty,crowd:false}];
    const out=qs.find(q=>!onPitch(s,q));
    if(out)return [{playerId:id,from,to:out,crowd:true}];
    const to=preferred(p,qs.filter(q=>onPitch(s,q)));
    if(!to)return [];
    const occ=at(to);
    if(!occ)return [];
    const chain=visit(from,occ.id,new Set([...seen,id]));
    return chain.length?[...chain,{playerId:id,from,to,crowd:false}]:[];
  }
  return visit(ap,defenderId,new Set());
}
// Plan only: apply deepest displacement first, resolving ball and crowd consequences.
