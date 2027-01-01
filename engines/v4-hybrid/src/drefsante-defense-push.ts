import type {PushChoice} from "./push.js";
import {hasNativeTackleZone} from "./drefsante-block-metrics.js";
/** Native opposing carrier push: avoid the carrier's TD, prefer the border,
 * then fresh friendly support and distance from the carrier's TD.
 * Row-major tie order matches the qualified central horizontal fixtures.
 * Non-carriers and same-team chain pushes retain the common resolver.
 */
export const chooseNativeDefenseCarrierPush:PushChoice=(s,p,choices)=>{
 if(!choices.length||p.side===s.activeSide||s.ball.kind!=="carried"||s.ball.playerId!==p.id)return undefined;
 const goal=(x:number)=>p.side===0?s.width-1-x:x;
 const edge=(q:{x:number;y:number})=>Math.min(q.x,s.width-1-q.x,q.y,s.height-1-q.y);
 const notGoal=choices.filter(q=>goal(q.x)>0);
 const candidates=notGoal.length?notGoal:choices;
 const support=(q:{x:number;y:number})=>{
  const adjacent=s.players.filter(a=>a.side!==p.side&&a.position&&Math.max(Math.abs(a.position.x-q.x),Math.abs(a.position.y-q.y))===1);
  if(!adjacent.length)return -edge(q);
  return adjacent.reduce((n,a)=>n+(!a.used&&hasNativeTackleZone(a)?100:a.used&&hasNativeTackleZone(a)?1:0),0);
 };
 const border=candidates.filter(q=>edge(q)===0);
 if(border.length===1)return border[0];
 return (border.length?border:candidates).slice().sort((a,b)=>support(b)-support(a)||goal(b.x)-goal(a.x)||a.y-b.y||a.x-b.x)[0];
};
