import {Rng} from '../index.js';
export type ScriptDraw=Readonly<{domain:number;value:number}>;
export class ProjectionDrawRequired extends Error{
 constructor(readonly domain:number){super('Projection draw required');}
}
export class ProjectionDrawLimit extends Error{}
export class ScriptedProjectionRng extends Rng{
 #cursor=0;
 readonly #script:readonly ScriptDraw[];
 constructor(script:readonly ScriptDraw[],readonly maxDraws:number){
  super([1,0,0,0]);
  if(!Number.isSafeInteger(maxDraws)||maxDraws<0)throw new RangeError('Invalid draw limit');
  this.#script=script.map(d=>Object.freeze({...d}));
 }
 get consumedDraws(){return this.#cursor;}
 override uniform(n:number):number{
  if(!Number.isSafeInteger(n)||n<1||n>0x100000000)throw new RangeError('Invalid draw domain');
  if(this.#cursor>=this.maxDraws)throw new ProjectionDrawLimit('Projection draw limit');
  const d=this.#script[this.#cursor];
  if(!d)throw new ProjectionDrawRequired(n);
  if(d.domain!==n||!Number.isSafeInteger(d.value)||d.value<0||d.value>=n)throw new Error('Projection script mismatch');
  this.#cursor++;return d.value;
 }
 override next():number{throw new Error('Raw RNG unsupported in projection');}
 override state():number[]{throw new Error('Scripted RNG has no live state');}
 assertConsumed():void{if(this.#cursor!==this.#script.length)throw new Error('Unused projection draws');}
}
