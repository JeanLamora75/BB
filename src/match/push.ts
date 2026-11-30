import {cell,coords,neighbors,type Side} from '../index.js';
export interface PushPlayer {readonly id:number;readonly side:Side;readonly cell:number;readonly standing:boolean}
export interface PushSquare {readonly x:number;readonly y:number;readonly cell:number|null}
export interface PushStep {readonly id:number;readonly from:number;readonly to:number|null;readonly exit:PushSquare|null}
export interface PushPlan {readonly steps:readonly PushStep[];readonly follow:PushStep|null;readonly bounce:readonly number[];readonly crowdBall:readonly PushSquare[]}
export function pushSquares(from:number,target:number):readonly PushSquare[]{
 if(!neighbors(from).includes(target))throw new Error('Poussée non adjacente');
 const [ax,ay]=coords(from),[bx,by]=coords(target),dx=bx-ax,dy=by-ay;
 const offsets:readonly (readonly [number,number])[]=dx===0?[[-1,dy],[0,dy],[1,dy]]:dy===0?[[dx,-1],[dx,0],[dx,1]]:[[dx,0],[dx,dy],[0,dy]];
 return offsets.map(([x,y])=>{const a=bx+x,b=by+y;return {x:a,y:b,cell:a>=0&&a<26&&b>=0&&b<15?cell(a,b):null};});
}
function options(from:number,target:number,occupied:ReadonlyMap<number,number>):readonly PushSquare[]{
 const all=pushSquares(from,target),free=all.filter(p=>p.cell!==null&&!occupied.has(p.cell));
 if(free.length)return free;
 const crowd=all.filter(p=>p.cell===null);return crowd.length?crowd:all;
}
export function legalPushSquares(from:number,target:number,players:readonly PushPlayer[]):readonly PushSquare[]{
 const occupied=new Map(players.map(p=>[p.cell,p.id]));
 if(occupied.size!==players.length)throw new Error('Collision initiale');
 return options(from,target,occupied);
}
// Choices are supplied by the moving coach in primary-to-secondary order.
// Result steps run in reverse order so an occupied destination is freed first.
export function planPush(players:readonly PushPlayer[],attacker:number,defender:number,choices:readonly number[],follow:boolean,looseBall:number|null=null,carrier:number|null=null):PushPlan{
 const ids=new Map(players.map(p=>[p.id,p]));
 const occupied=new Map(players.map(p=>[p.cell,p.id]));
 if(ids.size!==players.length||occupied.size!==players.length)throw new Error('Identités ou positions dupliquées');
 for(const p of players)coords(p.cell);
 if(looseBall!==null)coords(looseBall);
 if(carrier!==null&&!ids.has(carrier))throw new Error('Porteur inconnu');
 if(carrier!==null&&looseBall!==null)throw new Error('Deux ballons');
 const a=ids.get(attacker),b=ids.get(defender);
 if(!a||!b||!a.standing||!b.standing||a.side===b.side||!neighbors(a.cell).includes(b.cell))throw new Error('Blocage initial illégal');
 const steps:PushStep[]=[],bounce:number[]=[],crowdBall:PushSquare[]=[];
 const visited=new Set<number>();let choice=0;
 function move(from:number,p:PushPlayer):void{
   if(visited.has(p.id)||p.id===attacker)throw new Error('Cycle de poussée');
   visited.add(p.id);
   const opts=options(from,p.cell,occupied),index=choices[choice++];
   if(index===undefined||!Number.isInteger(index)||index<0||index>=opts.length)throw new Error('Choix de poussée manquant ou illégal');
   const dest=opts[index]!;
   if(dest.cell!==null){
     const next=occupied.get(dest.cell);
     if(next!==undefined)move(p.cell,ids.get(next)!);
   }
   occupied.delete(p.cell);
   if(dest.cell!==null){occupied.set(dest.cell,p.id);if(dest.cell===looseBall)bounce.push(dest.cell);}
   else if(p.id===carrier)crowdBall.push(dest);
   steps.push({id:p.id,from:p.cell,to:dest.cell,exit:dest.cell===null?dest:null});
 }
 move(a.cell,b);
 if(choice!==choices.length)throw new Error('Choix superflu');
 const pursuit=follow?{id:a.id,from:a.cell,to:b.cell,exit:null}:null;
 if(pursuit&&occupied.has(b.cell))throw new Error('Case de poursuite occupée');
 if(pursuit&&b.cell===looseBall)bounce.push(b.cell);
 return {steps,follow:pursuit,bounce,crowdBall};
}
