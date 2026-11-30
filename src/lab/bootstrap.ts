/** Experimental percentile bootstrap. Resampling unit is a complete seed block,
 * never an individual match. Independent analysis PRNG, no simulation RNG access. */
export const BOOTSTRAP_VERSION='bb-block-percentile-v1';
export const BOOTSTRAP_REPLICATES=4000;
export const MIN_BOOTSTRAP_BLOCKS=5;
export type Interval={method:typeof BOOTSTRAP_VERSION;replicates:number;blocks:number;estimate:number;lower:number;upper:number;confidence:0.95};
export function blockInterval(means:readonly number[],seed:number):Interval|null{
 if(means.some(n=>!Number.isFinite(n)))throw Error('Moyenne de bloc invalide');
 if(means.length<MIN_BOOTSTRAP_BLOCKS)return null;
 // Independent uint32 LCG with rejection for unbiased index selection.
 let state=seed>>>0;
 const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state;};
 const limit=Math.floor(0x100000000/means.length)*means.length;
 const index=()=>{let n=next();while(n>=limit)n=next();return n%means.length;};
 const samples:number[]=[];
 for(let r=0;r<BOOTSTRAP_REPLICATES;r++){
  let total=0;for(let j=0;j<means.length;j++)total+=means[index()]!;
  samples.push(total/means.length);
 }
 samples.sort((a,b)=>a-b);
 const quantile=(p:number)=>{const pos=(samples.length-1)*p,i=Math.floor(pos);return samples[i]!+(samples[Math.min(i+1,samples.length-1)]!-samples[i]!)*(pos-i);};
 return {method:BOOTSTRAP_VERSION,replicates:BOOTSTRAP_REPLICATES,blocks:means.length,estimate:means.reduce((a,b)=>a+b,0)/means.length,lower:quantile(.025),upper:quantile(.975),confidence:.95};
}
