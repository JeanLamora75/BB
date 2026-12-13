import {SKILL_IDS, PLAYER_PROFILES} from "./shared-references.generated.js";
export const WIDTH=26, HEIGHT=15, CELLS=390;
function integer(n:number,min:number,max:number):void {if(!Number.isInteger(n)||n<min||n>max)throw new RangeError('Valeur hors limites');}
export function cell(x:number,y:number):number {integer(x,0,25);integer(y,0,14);return y*WIDTH+x;}
export function coords(i:number):readonly [number,number] {integer(i,0,389);return [i%WIDTH,Math.floor(i/WIDTH)];}
const adjacent=Array.from({length:CELLS},(_,i)=>{const [x,y]=coords(i);const a:number[]=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if((dx||dy)&&x+dx>=0&&x+dx<WIDTH&&y+dy>=0&&y+dy<HEIGHT)a.push(cell(x+dx,y+dy));return Object.freeze(a);});
export function neighbors(i:number):readonly number[]{integer(i,0,389);return adjacent[i]!;}
export type Side=0|1;
interface Piece {side:Side;cell:number;tackle:boolean}
export class Board {
  #occupancy=new Int16Array(CELLS).fill(-1);
  #zones=[new Uint8Array(CELLS),new Uint8Array(CELLS)];
  #pieces=new Map<number,Piece>();
  occupant(i:number):number {integer(i,0,389);return this.#occupancy[i]!;}
  zone(side:Side,i:number):number {integer(side,0,1);integer(i,0,389);return this.#zones[side]![i]!;}
  #influence(p:Piece,d:number):void {if(p.tackle)for(const n of neighbors(p.cell)){const z=this.#zones[p.side]!;z[n]=z[n]!+d;}}
  set(id:number,side:Side,i:number,tackle:boolean):void {integer(id,0,31);integer(side,0,1);integer(i,0,389);const occupant=this.occupant(i);if(occupant!==-1&&occupant!==id)throw new Error('Case occupée');const old=this.#pieces.get(id);if(old&&old.side!==side)throw new Error('Équipe immuable');this.remove(id);const p={side,cell:i,tackle};this.#pieces.set(id,p);this.#occupancy[i]=id;this.#influence(p,1);}
  remove(id:number):void {integer(id,0,31);const old=this.#pieces.get(id);if(!old)return;this.#influence(old,-1);this.#occupancy[old.cell]=-1;this.#pieces.delete(id);}
  assertConsistent():void {const occ=new Int16Array(CELLS).fill(-1);const z=[new Uint8Array(CELLS),new Uint8Array(CELLS)];for(const [id,p] of this.#pieces){if(occ[p.cell]!==-1)throw new Error('Collision');occ[p.cell]=id;if(p.tackle)for(const n of neighbors(p.cell))z[p.side]![n]=z[p.side]![n]!+1;}for(let i=0;i<CELLS;i++)if(occ[i]!==this.#occupancy[i]||z[0]![i]!==this.#zones[0]![i]||z[1]![i]!==this.#zones[1]![i])throw new Error('Terrain incohérent');}
}
export const SKILLS=Object.freeze(SKILL_IDS);
export function skillMask(ids:readonly number[]):Uint32Array {const m=new Uint32Array(2);for(const id of ids){integer(id,0,63);m[id>>>5]=(m[id>>>5]!|(1<<(id&31)))>>>0;}return m;}
export function hasSkill(m:Uint32Array,id:number):boolean {integer(id,0,63);return ((m[id>>>5]??0)&(1<<(id&31)))!==0;}
export interface Profile {readonly role:string;readonly ma:number;readonly st:number;readonly ag:number;readonly av:number;readonly cost:number;readonly skills:readonly number[]}
export interface Player {readonly id:string;readonly profile:Profile}
export interface Team {readonly id:string;readonly name:string;readonly rerollCost:number;readonly players:readonly Player[]}
function profile(role:string,ma:number,st:number,ag:number,av:number,cost:number,skills:number[]=[]):Profile {return Object.freeze({role,ma,st,ag,av,cost,skills:Object.freeze(skills)});}
function team(id:string,name:string,rerollCost:number,groups:readonly [number,Profile][]):Team {const players:Player[]=[];for(const [count,p] of groups)for(let i=0;i<count;i++)players.push(Object.freeze({id:id+String(players.length+1).padStart(2,'0'),profile:p}));return Object.freeze({id,name,rerollCost,players:Object.freeze(players)});}
function referenceProfile(id:keyof typeof PLAYER_PROFILES):Profile {
  const p=PLAYER_PROFILES[id];
  return profile(p.position,p.ma,p.st,p.ag,p.av,p.cost,p.skills.map(skill=>SKILLS[skill]));
}
export const TEAMS=Object.freeze([
team('H',"Lions d'Acier",50000,[[6,referenceProfile('human_lineman')],[2,referenceProfile('human_thrower')],[2,referenceProfile('human_catcher')],[2,referenceProfile('human_blitzer')]]),
team('O','Crânes Rouges',60000,[[6,referenceProfile('orc_lineman')],[2,referenceProfile('orc_thrower')],[2,referenceProfile('orc_black_orc')],[2,referenceProfile('orc_blitzer')]]),
team('E',"Flèches d'Émeraude",50000,[[6,referenceProfile('elf_lineman')],[1,referenceProfile('elf_thrower')],[2,referenceProfile('elf_catcher')],[2,referenceProfile('elf_wardancer')]])]);
export function instantiate(t:Team,side:Side):readonly Player[]{integer(side,0,1);return Object.freeze(t.players.map(p=>Object.freeze({id:`${side}:${p.id}`,profile:p.profile})));}
export const RNG_VERSION='xoshiro128ss-v1';
function rotl(x:number,k:number):number{return ((x<<k)|(x>>>(32-k)))>>>0;}
export class Rng {
  #s:Uint32Array;
  constructor(state:readonly number[]){if(state.length!==4)throw new RangeError('État RNG');for(const n of state)integer(n,0,0xffffffff);if(state.every(n=>n===0))throw new RangeError('État nul');this.#s=Uint32Array.from(state);}
  static fromSeed(seed:number,stream:number):Rng{integer(seed,0,0xffffffff);integer(stream,0,0xffffffff);let x=(seed^Math.imul(stream,0x9e3779b9))>>>0;const words=Array.from({length:4},()=>{x=(x+0x9e3779b9)>>>0;let z=x;z=Math.imul(z^(z>>>16),0x21f0aaad);z=Math.imul(z^(z>>>15),0x735a2d97);return (z^(z>>>15))>>>0;});if(!words.some(n=>n!==0))words[0]=1;return new Rng(words);}
  state():number[]{return Array.from(this.#s);}
  next():number{let [a,b,c,d]=this.#s as unknown as [number,number,number,number];const result=Math.imul(rotl(Math.imul(b,5),7),9)>>>0;const t=b<<9;c^=a;d^=b;b^=c;a^=d;c^=t;d=rotl(d,11);this.#s[0]=a;this.#s[1]=b;this.#s[2]=c;this.#s[3]=d;return result;}
  uniform(n:number):number{integer(n,1,0x100000000);const limit=0x100000000-0x100000000%n;let r:number;do{r=this.next();}while(r>=limit);return r%n;}
  die(n:number):number{return this.uniform(n)+1;}
  block():number{return [0,1,2,2,3,4][this.uniform(6)]!;}
}
type Value=string|number|boolean|null;
export interface Event {readonly seq:number;readonly version:1;readonly type:string;readonly data:Readonly<Record<string,Value>>}
export class Journal {#events:Event[]=[];append(type:string,data:Record<string,Value>):Event{if(!type)throw new Error('Type vide');for(const v of Object.values(data))if(v!==null&&!['string','number','boolean'].includes(typeof v)||typeof v==='number'&&!Number.isFinite(v))throw new Error('Donnée non sérialisable');const e=Object.freeze({seq:this.#events.length,version:1 as const,type,data:Object.freeze({...data})});this.#events.push(e);return e;}snapshot():readonly Event[]{return Object.freeze([...this.#events]);}}
