import { assertState, onPitch, rollD6, type MatchState, type Side, type Position, type Ball } from "./state.js";
import { uniform, resolveBallArrival } from "./ball-resolution.js";
import { setupDrive } from "./setup.js";
const dirs = [-1,0,1].flatMap(x=>[-1,0,1].filter(y=>x!==0||y!==0).map(y=>({x,y})));
export function touchback(s:MatchState, receiver:Side):Ball {
  const best=s.players.filter(p=>p.side===receiver&&p.position!==null&&p.posture==="standing")
    .sort((a,b)=>receiver===0?a.position!.x-b.position!.x:b.position!.x-a.position!.x)[0];
  return best?{kind:"carried",playerId:best.id}:{kind:"loose",position:{x:receiver===0?6:19,y:7}};
}
export function kickoff(prepared:MatchState,receiver:Side,seed:number,rain=false){
  if(prepared.ball.kind!=="offPitch")throw new Error("drive not prepared");
  const s=setupDrive(prepared,receiver);
  const a=uniform(seed,7),b=uniform(a.seed,11),d=uniform(b.seed,8),dist=rollD6(d.seed);
  const depth=a.value+4, direction=dirs[d.value]!;
  const aim={x:receiver===0?12-depth:13+depth,y:b.value+2};
  const land={x:aim.x+direction.x*dist.value,y:aim.y+direction.y*dist.value};
  const inHalf=(p:Position)=>onPitch(s,p)&&(receiver===0?p.x<=12:p.x>=13);
  let ball:Ball, events:readonly string[];seed=dist.seed;
  if(!inHalf(land)){ball=touchback(s,receiver);events=["touchback"];}
  else {
    const r=resolveBallArrival(s,land,seed,rain);seed=r.seed;ball=r.ball;events=r.events;
    if(ball.kind==="loose"&&!inHalf(ball.position)){ball=touchback(s,receiver);events=[...events,"touchback"];}
  }
  const match:MatchState={...s,activeSide:receiver,ball};
  assertState(match);return {match,seed,aim,land,events};
}
// Native simplified kickoff only: no kickoff-event table or weather changes yet.
