import { assertState, type MatchState, type Player, type Side } from "./state.js";
const DEF = [[0,6],[0,7],[0,8],[1,3],[1,11],[2,5],[2,9],[3,1],[3,13],[5,7],[8,7]] as const;
const OFF = [[0,6],[0,7],[0,8],[1,3],[1,11],[3,5],[3,9],[4,7],[6,2],[6,12],[9,7]] as const;
export function frontPriority(p: Player): number {
  const handler = ["Sure Hands","Catch","Pass"].some(s => p.skills.includes(s));
  // Native AV is breaking threshold; +1 is constant across all players.
  return p.st*30+(p.av+1)*5+(p.skills.includes("Block")?10:0)-(handler?40:0)-p.ma*3;
}
export function setupTeam(match: MatchState, side: Side, receiving: boolean): MatchState {
  if(match.width!==26||match.height!==15) throw new Error("standard BB2016 setup requires 26x15");
  if(match.players.some(p=>p.side===side&&p.position!==null)) throw new Error("team already on pitch");
  const slots=receiving?OFF:DEF;
  const eligible=match.players.filter(p=>p.side===side&&p.availability==="reserve")
    .sort((a,b)=>frontPriority(b)-frontPriority(a)).slice(0,11);
  const placed=new Map(eligible.map((p,i)=>{
    const [d,y]=slots[i]!;
    return [p.id,{x:side===0?12-d:13+d,y}] as const;
  }));
  const next:MatchState={...match,players:match.players.map(p=>{
    const position=placed.get(p.id);
    if(!position)return p;
    const {availability,...rest}=p;
    return {...rest,position,posture:"standing",used:false};
  })};
  assertState(next);return next;
}
export function setupDrive(match:MatchState, receiver:Side):MatchState {
  const kicker:Side=receiver===0?1:0;
  return setupTeam(setupTeam(match,kicker,false),receiver,true);
}
