// LUGL BB2016 game.rs: draw/outcomes, pinned f5c107d8.
// Replay must start from a fresh state on each invocation.
export type SelectiveDraw=(probabilities:readonly number[])=>number;
type Choice={index:number;collapsed:boolean};
type Trace=Choice & {probabilities:number[];prefix:number};
export function enumerateLugl<T>(replay:(draw:SelectiveDraw)=>T,epsilon=0.01,maxOut=512){
 if(!Number.isFinite(epsilon)||epsilon<0||epsilon>1||!Number.isSafeInteger(maxOut)||maxOut<1)throw new Error("invalid enumeration controls");
 let script:Choice[]=[];
 const outcomes:{state:T;rawProbability:number;probability:number}[]=[];
 let capped=false;
 for(;;){
  let mass=1;
  const trace:Trace[]=[];
  const state=replay(input=>{
   const probabilities=input.map(Math.fround);
   if(!probabilities.length||probabilities.some(p=>!Number.isFinite(p)||p<0||p>1)||!probabilities.some(p=>p>0))throw new Error("invalid draw");
   let choice=script[trace.length];
   if(!choice){
    const first=probabilities.findIndex(p=>p>0&&mass*p>=epsilon);
    let best=0;
    for(let i=1;i<probabilities.length;i++)if(probabilities[i]!>=probabilities[best]!)best=i;
    choice=first<0?{index:best,collapsed:true}:{index:first,collapsed:false};
   }
   const p=probabilities[choice.index];
   if(p===undefined||p<=0)throw new Error("invalid replay choice");
   trace.push({...choice,probabilities,prefix:mass});
   if(!choice.collapsed)mass*=p;
   return choice.index;
  });
  if(trace.length<script.length)throw new Error("inconsistent replay");
  outcomes.push({state,rawProbability:mass,probability:mass});
  let next:Choice[]|undefined;
  for(let i=trace.length-1;i>=0&&!next;i--){
   const d=trace[i]!;
   if(d.collapsed)continue;
   for(let j=d.index+1;j<d.probabilities.length;j++){
    const p=d.probabilities[j]!;
    if(p>0&&d.prefix*p>=epsilon){
     next=trace.slice(0,i).map(({index,collapsed})=>({index,collapsed}));
     next.push({index:j,collapsed:false});
     break;
    }
   }
  }
  if(outcomes.length>=maxOut){capped=next!==undefined;break;}
  if(!next)break;
  script=next;
 }
 const rawMass=outcomes.reduce((sum,o)=>sum+o.rawProbability,0);
 if(!(rawMass>0))throw new Error("zero enumeration mass");
 for(const o of outcomes)o.probability/=rawMass;
 return {outcomes,rawMass,capped};
}
