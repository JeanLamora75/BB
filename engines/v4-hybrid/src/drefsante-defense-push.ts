import type {PushChoice} from "./push.js";
import type {SelectiveDraw} from "./lugl-enumeration.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
/** Native opposing carrier push: avoid the carrier's TD, prefer the border,
 * then fresh friendly support and distance from the carrier's TD.
 * Equally ranked destinations use a uniform draw in native square order.
 * Non-carriers and same-team chain pushes retain the common resolver.
 */
export const nativeDefenseCarrierPush=(draw:SelectiveDraw):PushChoice=>(s,p,choices)=>{
 if(!choices.length||p.side===s.activeSide)return undefined;
 const ball=s.ball.kind==="loose"?s.ball.position:s.ball.kind==="carried"?s.players.find(a=>s.ball.kind==="carried"&&a.id===s.ball.playerId)?.position:undefined;
 const carrier=!!ball&&ball.x===p.position?.x&&ball.y===p.position?.y;
 const ballDistance=(q:{x:number;y:number})=>ball?Math.max(Math.abs(q.x-ball.x),Math.abs(q.y-ball.y)):0;
 const goal=(x:number)=>p.side===0?s.width-1-x:x;
 const edge=(q:{x:number;y:number})=>Math.min(q.x,s.width-1-q.x,q.y,s.height-1-q.y);
 const notGoal=choices.filter(q=>goal(q.x)>0);
 const away=choices.filter(q=>ballDistance(q)!==1);
 const candidates=carrier?(notGoal.length?notGoal:choices):(away.length?away:choices);
 const support=(q:{x:number;y:number})=>{
  const adjacent=s.players.filter(a=>a.side!==p.side&&a.position&&Math.max(Math.abs(a.position.x-q.x),Math.abs(a.position.y-q.y))===1);
  if(!adjacent.length)return -edge(q);
  return adjacent.reduce((n,a)=>n+(!a.used&&hasNativeTackleZone(a)?100:a.used&&hasNativeTackleZone(a)?1:0),0);
 };
 const skills=p.skills.map(x=>x.replace(/ /g,"").toLowerCase());
 const teammate=(x:number,y:number)=>s.players.some(a=>a.side===p.side&&a.position?.x===x&&a.position?.y===y);
 const border=candidates.filter(q=>!skills.includes("standfirm")&&!skills.includes("sidestep")&&(
  q.x===0&&!teammate(1,q.y)||q.x===s.width-1&&!teammate(s.width-2,q.y)||
  q.y===0&&!teammate(q.x,1)||q.y===s.height-1&&!teammate(q.x,s.height-2)));
 if(border.length===1)return border[0];
 if(border.length>1){const straight=border.find(q=>ballDistance(q)!==1&&(q.x===p.position?.x||q.y===p.position?.y));if(straight)return straight;}
 if(!carrier&&p.position&&goal(p.position.x)>p.ma+(skills.includes("sprint")?3:2)){
  const far=Math.max(...candidates.map(ballDistance));let best=candidates.filter(q=>ballDistance(q)===far);
  if(edge(p.position)<8-s.turns[s.activeSide]){const nearest=Math.min(...best.map(edge));best=best.filter(q=>edge(q)===nearest);}
  best=best.slice().sort((a,b)=>a.y-b.y||a.x-b.x);return best.length===1?best[0]:best[draw(best.map(()=>1/best.length))];
 }
 const bestSupport=Math.max(...candidates.map(support)),supported=candidates.filter(q=>support(q)===bestSupport);
 const bestGoal=Math.max(...supported.map(q=>goal(q.x))),best=supported.filter(q=>goal(q.x)===bestGoal).sort((a,b)=>a.y-b.y||a.x-b.x);
 return best.length===1?best[0]:best[draw(best.map(()=>1/best.length))];
};
