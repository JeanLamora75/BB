import {coords} from '../dist/index.js';

// Count observed carrier movement, excluding transfers, setup and forced movement outside its activation.
export function carrierMovement(frames,side){
 const result={forward:0,backward:0,lateral:0,net:0,movements:0};
 for(let i=1;i<frames.length;i++){
  const a=frames[i-1].state,b=frames[i].state;
  const u=a.drive?.view,v=b.drive?.view;
  if(!u||!v||a.half!==b.half||a.score.some((n,j)=>n!==b.score[j])||
     a.turns.some((n,j)=>n!==b.turns[j])||u.side!==side||v.side!==side||u.bonus||v.bonus||
     u.ball.kind!=='held'||v.ball.kind!=='held'||u.ball.player!==v.ball.player)continue;
  const id=u.ball.player;
  if(u.activation?.id!==id&&v.activation?.id!==id)continue;
  const p=u.players.find(q=>q.id===id&&q.side===side),q=v.players.find(q=>q.id===id&&q.side===side);
  if(!p||!q||p.cell===null||q.cell===null||p.cell===q.cell)continue;
  const [x,y]=coords(p.cell),[xx,yy]=coords(q.cell);
  const dx=(xx-x)*(u.attackX===25?1:-1);
  result.forward+=Math.max(0,dx);result.backward+=Math.max(0,-dx);
  result.lateral+=Math.abs(yy-y);result.movements++;
 }
 result.net=result.forward-result.backward;
 return result;
}
