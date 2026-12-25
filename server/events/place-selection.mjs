import {randomInt} from 'node:crypto';
const fail=()=>Object.assign(Error('Configuration événementielle invalide'),{status:409});
const draw=()=>randomInt(0,1000000000)/1000000000;
// Eligibility (conditions, cooldowns and trigger) must be evaluated by the caller
// against authoritative state before selection. No effects are applied here.
export function selectPlaceEvents({templateEvents=[],placeEvents=[],context,random=draw}){
 const merged=new Map();
 for(const row of [...templateEvents,...placeEvents]){
  if(row.context_code===context)merged.set(row.event_code,row);
 }
 const selected=[],weighted=[];
 const roll=()=>{const n=random();if(!Number.isFinite(n)||n<0||n>=1)throw fail();return n;};
 for(const row of merged.values()){
  if(row.eligible!==true)continue;
  if(row.selection_mode==='always')selected.push(row);
  else if(row.selection_mode==='weighted'){
   if(!Number.isSafeInteger(row.selection_weight)||row.selection_weight<=0)throw fail();
   weighted.push(row);
  }else if(row.selection_mode==='independent'){
   const raw=row.probability_override??row.probability;
   if(raw==null)throw fail();
   const probability=Number(raw);
   if(!Number.isFinite(probability)||probability<0||probability>100)throw fail();
   if(roll()*100<probability)selected.push(row);
  }else throw fail();
 }
 if(weighted.length){
  const total=weighted.reduce((sum,row)=>sum+row.selection_weight,0);
  if(!Number.isSafeInteger(total))throw fail();
  let ticket=roll()*total;
  for(const row of weighted){ticket-=row.selection_weight;if(ticket<0){selected.push(row);break;}}
 }
 return selected;
}
